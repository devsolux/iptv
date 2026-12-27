import { expect, type Page, test } from '@playwright/test';

/** Answers like the native side: the setting and the system languages outlive a reload, which
 *  stands for a restart of the application. */
async function device(page: Page, system: string[], stored: unknown = null) {
  await page.addInitScript(
    ([languages, setting]) => {
      localStorage.setItem('system', localStorage.getItem('system') ?? languages ?? '[]');
      localStorage.setItem('stored', localStorage.getItem('stored') ?? setting ?? 'null');
      const invoke = async (command: string, args: Record<string, unknown>) => {
        if (command === 'system_languages') return JSON.parse(localStorage.getItem('system') ?? '');
        if (command === 'get_language') return JSON.parse(localStorage.getItem('stored') ?? '');
        if (command === 'set_language') {
          if (localStorage.getItem('refuse'))
            throw { code: 'storage', message: 'Local storage failed.' };
          localStorage.setItem('stored', JSON.stringify(args.language));
          return null;
        }
        if (command.startsWith('plugin:')) return null;
        const preview = '/src/lib/preview.ts';
        const { previewCommand } = await import(preview);
        return previewCommand(command, args);
      };
      Object.assign(window, {
        isTauri: true,
        __TAURI_INTERNALS__: { invoke, transformCallback: () => 0 },
        __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined },
      });
    },
    [JSON.stringify(system), JSON.stringify(stored)],
  );
}
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('stored'));
const root = (page: Page) => page.locator('html');
const navigation = (page: Page) => page.locator('#primary-navigation');
const openSettings = (page: Page) => navigation(page).locator('.nav-settings').click();
async function changeSystem(page: Page, languages: string[]) {
  await page.evaluate((list) => {
    localStorage.setItem('system', JSON.stringify(list));
    window.dispatchEvent(new Event('languagechange'));
  }, languages);
}

for (const [system, language, dir, title] of [
  [['it-IT', 'de-AT', 'fr-FR'], 'de', 'ltr', 'Quellen'],
  [['es-MX'], 'es', 'ltr', 'Fuentes'],
  [['ar-EG'], 'ar', 'rtl', 'المصادر'],
  [['ja-JP'], 'en', 'ltr', 'Sources'],
] as const)
  test(`Automatic shows ${language} for ${system.join(', ')}`, async ({ page }) => {
    await device(page, [...system]);
    // The first thing drawn is already in this language.
    await page.addInitScript(() => {
      new MutationObserver((_, observer) => {
        if (!document.querySelector('#root > *')) return;
        const { lang, dir } = document.documentElement;
        Object.assign(window, { firstScreen: `${lang} ${dir}` });
        observer.disconnect();
      }).observe(document, { childList: true, subtree: true });
    });
    await page.goto('/#/sources');
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    await expect(root(page)).toHaveAttribute('lang', language);
    await expect(root(page)).toHaveAttribute('dir', dir);
    expect(await page.evaluate(() => Reflect.get(window, 'firstScreen'))).toBe(
      `${language} ${dir}`,
    );
    expect(await stored(page)).toBe('null');
  });

test.describe('without a list from the system', () => {
  test.use({ locale: 'fr-CA' });
  test('Automatic uses the languages of the WebView', async ({ page }) => {
    await device(page, []);
    await page.goto('/');
    await expect(root(page)).toHaveAttribute('lang', 'fr');
  });
});

test('an invalid setting counts as Automatic, explicit English survives a restart', async ({
  page,
}) => {
  await device(page, ['tr-TR'], 'klingon');
  await page.goto('/');
  await expect(root(page)).toHaveAttribute('lang', 'tr');
  await openSettings(page);
  await expect(page.getByRole('radio', { name: 'Otomatik' })).toBeChecked();
  await page.getByRole('radio', { name: 'English' }).click();
  await changeSystem(page, ['de-DE']);
  await page.reload();
  await expect(root(page)).toHaveAttribute('lang', 'en');
  await expect(navigation(page).getByRole('link', { name: 'Sources' })).toBeVisible();
});

test('Français stays when the system changes, Automatic follows the system again', async ({
  page,
}) => {
  await device(page, ['en-US']);
  await page.goto('/');
  await openSettings(page);
  await page.getByRole('radio', { name: 'Français' }).click();
  await expect(page.getByRole('dialog', { name: 'Réglages' })).toBeVisible();
  await page.reload();
  await expect(root(page)).toHaveAttribute('lang', 'fr');
  await changeSystem(page, ['tr-TR']);
  await openSettings(page);
  await expect(page.getByRole('radio', { name: 'Français' })).toBeChecked();
  await page.getByRole('radio', { name: 'Automatique' }).click();
  await expect(root(page)).toHaveAttribute('lang', 'tr');
  const automatic = page.getByRole('radio', { name: 'Otomatik' });
  await expect(automatic).toBeChecked();
  await expect(automatic).toHaveAccessibleName(/Türkçe/);
  expect(await stored(page)).toBe('null');
  await page.reload();
  await expect(root(page)).toHaveAttribute('lang', 'tr');
  await changeSystem(page, ['de-DE']);
  await expect(root(page)).toHaveAttribute('lang', 'de');
});

test('switching to Arabic and back keeps the screen, the form and the focus', async ({ page }) => {
  await device(page, ['en-US']);
  await page.goto('/#/sources');
  const fields = page.locator('.source-form input:not([type=radio]):not([type=checkbox])');
  const guides = page.locator('.source-form textarea').first();
  await page.getByLabel('Source name').fill('Salon');
  await page.getByLabel('M3U playlist URL').fill('https://provider.example/list.m3u');
  await guides.fill('https://provider.example/guide.xml.gz');
  const values = () =>
    fields.evaluateAll((all) => all.map((field) => 'value' in field && field.value));
  const before = await values();
  expect(before).toContain('Salon');
  const side = () =>
    page.locator('.sidebar').evaluate((element) => element.getBoundingClientRect().x);
  expect(await side()).toBe(0);

  await openSettings(page);
  const arabic = page.getByRole('radio', { name: 'العربية' });
  await arabic.focus();
  await page.keyboard.press('Space');
  await expect(root(page)).toHaveAttribute('dir', 'rtl');
  await expect(page.getByRole('dialog', { name: 'الإعدادات' })).toHaveCSS('direction', 'rtl');
  await expect(arabic).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(navigation(page).getByRole('button', { name: 'الإعدادات' })).toBeFocused();
  await expect(page).toHaveURL(/#\/sources$/);
  expect(await values()).toEqual(before);
  await expect(guides).toHaveValue('https://provider.example/guide.xml.gz');
  await expect(guides).toHaveCSS('direction', 'ltr');
  expect(await side()).toBeGreaterThan(900);

  await openSettings(page);
  await page.getByRole('radio', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(root(page)).toHaveAttribute('dir', 'ltr');
  expect(await values()).toEqual(before);
  expect(await side()).toBe(0);
});

test('the language control works with a remote and names itself', async ({ page }) => {
  await device(page, ['en-US']);
  await page.goto('/');
  await navigation(page).getByRole('button', { name: 'Settings' }).focus();
  await page.keyboard.press('Enter');
  const group = page.getByRole('dialog', { name: 'Settings' }).getByRole('group', {
    name: 'Language',
  });
  await expect(group).toHaveAccessibleDescription(/^Automatic uses the first/);
  await expect(group.getByRole('radio')).toHaveCount(7);
  for (const [name, lang, dir] of [
    ['English', 'en', 'ltr'],
    ['Deutsch', 'de', 'ltr'],
    ['Türkçe', 'tr', 'ltr'],
    ['Español (España)', 'es', 'ltr'],
    ['Français', 'fr', 'ltr'],
    ['العربية', 'ar', 'rtl'],
  ] as const) {
    await expect(group.getByRole('radio', { name, exact: true })).toBeVisible();
    await expect(group.locator(`[lang=${lang}]`)).toHaveText(name);
    await expect(group.locator(`[lang=${lang}]`)).toHaveAttribute('dir', dir);
  }
  await group.getByRole('radio', { name: 'Automatic' }).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  // Moving through the list selects nothing; only OK does.
  await expect(group.getByRole('radio', { name: 'Deutsch' })).toBeFocused();
  expect(await stored(page)).toBe('null');
  await expect(root(page)).toHaveAttribute('lang', 'en');
  await page.keyboard.press('Enter');
  await expect(root(page)).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('radio', { name: 'Deutsch' })).toBeChecked();
  expect(await stored(page)).toBe('"de"');
});

test('a refused save is reported, and the application stays usable', async ({ page }) => {
  await device(page, ['en-US']);
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('refuse', 'yes'));
  await openSettings(page);
  await page.getByRole('radio', { name: 'Deutsch' }).click();
  const alert = page.getByRole('dialog').getByRole('alert');
  await expect(alert).toContainText('konnte nicht gespeichert werden');
  await expect(root(page)).toHaveAttribute('lang', 'de');
  expect(await stored(page)).toBe('null');
  await page.evaluate(() => localStorage.removeItem('refuse'));
  await alert.getByRole('button', { name: 'Erneut versuchen' }).click();
  await expect(alert).toHaveCount(0);
  expect(await stored(page)).toBe('"de"');
});

test('arrow keys follow the reading direction in Arabic', async ({ page }) => {
  await device(page, ['ar-EG']);
  await page.goto('/');
  const cards = page.locator('.channel-card');
  const x = (index: number) => cards.nth(index).evaluate((card) => card.getBoundingClientRect().x);
  await cards.first().focus();
  expect(await x(1)).toBeLessThan(await x(0));
  await page.keyboard.press('ArrowLeft');
  await expect(cards.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(cards.first()).toBeFocused();

  await page.goto('/#/guide');
  // Until the guide is loaded, each row holds a placeholder instead of its programmes.
  const programmes = page.locator('.guide-row').nth(1).locator('.programme:not(.empty-programme)');
  await programmes.first().focus();
  await page.keyboard.press('ArrowLeft');
  await expect(programmes.nth(1)).toBeFocused();
  const [first, second] = await programmes.evaluateAll((all) =>
    all.map((element) => element.getBoundingClientRect().x),
  );
  expect(second).toBeLessThan(first ?? 0);
});

test('a missing Arabic message appears in English, everything else stays Arabic', async ({
  page,
}) => {
  await device(page, ['de-DE'], 'ar');
  await page.route(/\/i18n\/ar\.ts/, async (route) => {
    const response = await route.fetch();
    const complete = await response.text();
    const body = complete.replace(/["']nav\.guide["']:\s*(["']).*?\1,/, '');
    expect(body).not.toBe(complete);
    await route.fulfill({ response, body });
  });
  await page.goto('/');
  await expect(navigation(page).getByRole('link', { name: 'TV guide' })).toBeVisible();
  await expect(navigation(page).getByRole('link', { name: 'المصادر' })).toBeVisible();
  await expect(root(page)).toHaveAttribute('lang', 'ar');
  await expect(root(page)).toHaveAttribute('dir', 'rtl');
  expect(await stored(page)).toBe('"ar"');
});

for (const language of ['en', 'de', 'tr', 'es', 'fr', 'ar'])
  test(`${language} fits on narrow and wide screens`, async ({ page }) => {
    await device(page, [], language);
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 760 });
      for (const [route, ready] of [
        ['channels', '.channel-card'],
        ['guide', '.guide-row'],
        ['countries', '.country-card'],
        ['sources', '.source-form'],
      ] as const) {
        await page.goto(`/#/${route}`);
        await expect(page.locator(ready).first()).toBeVisible();
        // Neither the page nor one of its texts may be wider than the space it has.
        const outside = await page.evaluate(() =>
          [
            ...document.querySelectorAll(
              '.nav-item, .button, .page-heading *, .source-form *, dialog *',
            ),
          ]
            .filter((element) => {
              const { left, right, width: size } = element.getBoundingClientRect();
              return size > 0 && (left < -1 || right > innerWidth + 1);
            })
            .map((element) => element.textContent),
        );
        expect(outside, `${route} at ${width}`).toEqual([]);
      }
      await openSettings(page);
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('radio')).toHaveCount(7);
      const box = await dialog.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width);
      await page.keyboard.press('Escape');
    }
  });
