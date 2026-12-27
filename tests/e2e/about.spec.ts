import { expect, type Page, test } from '@playwright/test';

type Notes = { date: string | null; blocks: unknown[] } | null;
const text = (value: string) => [{ text: value, marks: [] }];
const list = (items: string[]) => ({
  type: 'list',
  start: null,
  items: items.map((item) => [{ type: 'paragraph', spans: text(item) }]),
});
const short: Notes = { date: '2026-11-02', blocks: [list(['Only entry'])] };
const url = `https://provider.example/${'path'.repeat(80)}`;
const long: Notes = {
  date: '2026-11-02',
  blocks: [
    { type: 'heading', level: 3, spans: text('Added') },
    { type: 'paragraph', spans: text(url) },
    { type: 'code', text: `first line\n  second line ${'x'.repeat(300)}` },
    list(Array.from({ length: 1000 }, (_, index) => `Entry ${index + 1}`)),
    { type: 'paragraph', spans: text('The very last line') },
  ],
};

/** Answers like the native side, with these notes. `menu` stands for the item in the menu bar. */
async function application(page: Page, notes: unknown, language = 'en') {
  await page.addInitScript(
    ([payload, language]) => {
      const callbacks: ((event: unknown) => void)[] = [];
      const listeners = new Map<string, number>();
      const invoke = async (command: string, args: Record<string, unknown>) => {
        if (command === 'release_notes') {
          if (payload === 'refused') throw { code: 'STORAGE', message: 'Refused.' };
          return JSON.parse(payload ?? 'null');
        }
        if (command === 'get_language') return language;
        if (command === 'plugin:event|listen')
          listeners.set(String(args.event), Number(args.handler));
        if (command.startsWith('plugin:')) return null;
        const preview = '/src/lib/preview.ts';
        const { previewCommand } = await import(preview);
        return previewCommand(command, args);
      };
      Object.assign(window, {
        isTauri: true,
        __TAURI_INTERNALS__: {
          invoke,
          transformCallback: (callback: (event: unknown) => void) => callbacks.push(callback) - 1,
        },
        __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined },
        menu: () => {
          const handler = callbacks[listeners.get('open-about') ?? -1];
          handler?.({ event: 'open-about', id: 0, payload: null });
          return Boolean(handler);
        },
      });
    },
    [notes === 'refused' ? 'refused' : JSON.stringify(notes), language] as const,
  );
}
const menu = (page: Page) =>
  expect.poll(() => page.evaluate(() => Reflect.get(window, 'menu')())).toBe(true);
const dialog = (page: Page) => page.getByRole('dialog', { name: 'About IPTV' });
const panel = (page: Page) => dialog(page).getByRole('region', { name: 'What’s New' });
const scroll = (page: Page) => panel(page).evaluate((element) => element.scrollTop);
const range = (page: Page) =>
  panel(page).evaluate((element) => element.scrollHeight - element.clientHeight);
const height = async (page: Page) => (await panel(page).boundingBox())?.height;

test('the dialog has one size for short, missing and very long notes', async ({ browser }) => {
  const sizes = [];
  for (const notes of [short, null, long]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await application(page, notes);
    await page.goto('/');
    await menu(page);
    await expect(panel(page)).toHaveAttribute('aria-busy', 'false');
    expect(await height(page)).toBe(450);
    if (notes === long) expect(await range(page)).toBeGreaterThan(10_000);
    else expect(await range(page)).toBe(0);
    const box = await dialog(page).boundingBox();
    sizes.push([box?.width, box?.height]);
    // Only the panel scrolls, and only down.
    for (const element of [dialog(page), panel(page)])
      expect(await element.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
    expect(await dialog(page).evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
    await page.close();
  }
  expect(sizes[1]).toEqual(sizes[0]);
  expect(sizes[2]).toEqual(sizes[0]);
});

test('the dialog names the product and its version once, Settings does not', async ({ page }) => {
  await application(page, short);
  await page.goto('/');
  await page.getByRole('button', { name: 'About IPTV' }).click();
  await expect(dialog(page).getByText('IPTV', { exact: true })).toBeVisible();
  await expect(dialog(page).getByText('1.0.0')).toHaveCount(1);
  await expect(dialog(page).getByText('Version 1.0.0', { exact: true })).toBeVisible();
  // The day stays the same in every time zone.
  await expect(dialog(page).locator('time')).toHaveText('November 2, 2026');
  await expect(panel(page)).toHaveText('Only entry');
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'About IPTV' })).toBeFocused();
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByRole('radio')).toHaveCount(7);
  await expect(settings).not.toContainText(/1\.0\.0|What’s New|About/);
});
for (const timezoneId of ['Pacific/Honolulu', 'Pacific/Kiritimati'])
  test.describe(timezoneId, () => {
    test.use({ timezoneId });
    test('the date of the release does not move', async ({ page }) => {
      await application(page, short);
      await page.goto('/');
      await menu(page);
      await expect(dialog(page).locator('time')).toHaveText('November 2, 2026');
    });
  });

for (const [reason, notes] of [
  ['missing', null],
  ['refused', 'refused'],
  ['not what the contract says', { date: 'soon', blocks: [{ type: 'script' }] }],
] as const)
  test(`notes that are ${reason} leave a message and the version`, async ({ page }) => {
    await application(page, notes);
    await page.goto('/');
    await menu(page);
    await expect(panel(page)).toHaveText('No release notes available for this version.');
    await expect(dialog(page).getByText('Version 1.0.0')).toBeVisible();
    expect(await height(page)).toBe(450);
  });

test('the keyboard and the wheel reach the last line', async ({ page }) => {
  await application(page, long);
  await page.goto('/');
  await menu(page);
  const last = panel(page).getByText('The very last line');
  await expect(last).toBeAttached();
  await expect(panel(page)).toBeFocused();
  const heading = dialog(page).getByRole('heading', { name: 'What’s New' });
  const before = await heading.boundingBox();

  await page.keyboard.press('ArrowDown');
  await expect.poll(() => scroll(page)).toBeGreaterThan(0);
  const line = await scroll(page);
  await page.keyboard.press('PageDown');
  await expect.poll(() => scroll(page)).toBeGreaterThan(line + 200);
  await page.keyboard.press('End');
  await expect(last).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Home');
  await expect.poll(() => scroll(page)).toBe(0);

  await panel(page).hover();
  await page.mouse.wheel(0, 1_000_000);
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await heading.boundingBox()).toEqual(before);
  await expect(dialog(page).getByRole('button', { name: 'Close dialog' })).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  // Code keeps its lines, and nothing is cut off at the side.
  const code = panel(page).locator('pre');
  await expect(code).toContainText('first line\n  second line');
  await expect(code).toHaveCSS('white-space', /pre-wrap|^preserve$/);
  await expect(panel(page).getByText(url)).toBeAttached();
  expect(await panel(page).evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
});

test('the menu keeps an open dialog where it is and opens a closed one at the top', async ({
  page,
}) => {
  await application(page, long);
  await page.goto('/');
  await menu(page);
  await page.keyboard.press('End');
  // The browser scrolls smoothly, so the position counts only at the end.
  await expect.poll(async () => (await range(page)) - (await scroll(page))).toBeLessThan(1);
  const position = await scroll(page);
  await menu(page);
  await expect(page.getByRole('dialog')).toHaveCount(1);
  expect(await scroll(page)).toBe(position);
  await expect(panel(page)).toBeFocused();
  await dialog(page).getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await menu(page);
  await expect(panel(page)).toBeFocused();
  expect(await scroll(page)).toBe(0);
});

test('a remote and Tab leave the notes, Back closes only the dialog on top', async ({ page }) => {
  await application(page, long);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await menu(page);
  const close = dialog(page).getByRole('button', { name: 'Close dialog' });
  await expect(panel(page)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(close).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(panel(page)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(close).toBeFocused();
  await page.evaluate(() => window.dispatchEvent(new Event('iptv-native-back')));
  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
});

test('a low window or large text shrinks only the notes, and only as long as needed', async ({
  page,
}) => {
  await application(page, long);
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto('/');
  await menu(page);
  expect(await height(page)).toBe(450);
  const close = dialog(page).getByRole('button', { name: 'Close dialog' });
  const inside = async () => {
    const box = await dialog(page).boundingBox();
    const { height: window } = page.viewportSize() ?? { height: 0 };
    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(window);
    expect(await dialog(page).evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0);
    await expect(close).toBeInViewport({ ratio: 1 });
  };
  await page.setViewportSize({ width: 720, height: 480 });
  await expect.poll(() => height(page)).toBeLessThan(300);
  expect(await height(page)).toBeGreaterThan(150);
  await inside();
  await page.setViewportSize({ width: 1280, height: 700 });
  await expect.poll(() => height(page)).toBe(450);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '32px';
  });
  await expect.poll(() => height(page)).toBeLessThan(450);
  await inside();
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '';
  });
  await expect.poll(() => height(page)).toBe(450);
  await inside();
});

for (const [language, title, notes, version] of [
  ['de', 'Über IPTV', 'Neuerungen', 'Version 1.0.0'],
  ['tr', 'IPTV Hakkında', 'Yenilikler', 'Sürüm 1.0.0'],
  ['es', 'Acerca de IPTV', 'Novedades', 'Versión 1.0.0'],
  ['fr', 'À propos d’IPTV', 'Nouveautés', 'Version 1.0.0'],
  ['ar', 'حول IPTV', 'ما الجديد', 'الإصدار \u20681.0.0\u2069'],
] as const)
  test(`the dialog speaks ${language}, also on a phone`, async ({ page }) => {
    await application(page, short, language);
    await page.setViewportSize({ width: 360, height: 760 });
    await page.goto('/');
    await page.getByRole('button', { name: title }).click();
    const about = page.getByRole('dialog', { name: title });
    await expect(about.getByText(version, { exact: true })).toBeVisible();
    const region = about.getByRole('region', { name: notes });
    // The notes themselves are in English.
    await expect(region.locator('[lang=en]')).toHaveCSS('direction', 'ltr');
    expect((await region.boundingBox())?.height).toBe(450);
    const box = await about.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
  });

test('opening the dialog loads nothing from outside', async ({ page }) => {
  await application(page, long);
  await page.goto('/');
  await expect(page.locator('.channel-card').first()).toBeVisible();
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await menu(page);
  await expect(panel(page).getByText('The very last line')).toBeAttached();
  await expect(dialog(page).getByRole('link')).toHaveCount(0);
  const { origin } = new URL(page.url());
  expect(requests.filter((address) => new URL(address).origin !== origin)).toEqual([]);
});
