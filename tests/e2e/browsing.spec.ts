import { expect, type Page, test } from '@playwright/test';

test('fixture catalogue remains virtualized and navigates with remote keys', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('50,000', { exact: false }).first()).toBeVisible();
  await expect(page.locator('.channel-card').first()).toBeVisible();
  expect(await page.locator('.channel-card').count()).toBeLessThan(100);
  const card = page.locator('.channel-card').first();
  await card.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.channel-card').nth(1)).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.channel-card:focus')).toHaveCount(1);
});
test('reloading the catalogue keeps the grid position instead of jumping to the top', async ({
  page,
}) => {
  await page.goto('/');
  const grid = page.getByRole('region', { name: 'Channel grid' });
  await expect(page.locator('.channel-card').first()).toBeVisible();
  await grid.evaluate((element) => {
    element.scrollTop = 40_000;
  });
  await expect(page.locator('.channel-card[data-channel-index="0"]')).toHaveCount(0);
  const before = await grid.evaluate((element) => element.scrollTop);
  expect(before).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Reload catalogue' }).click();
  await expect(page.locator('.channel-card').first()).toBeVisible();
  expect(await grid.evaluate((element) => element.scrollTop)).toBe(before);
  await expect(page.locator('.channel-card[data-channel-index="0"]')).toHaveCount(0);
});
test('guide provides a bounded time window and programmatic TV focus', async ({ page }) => {
  await page.goto('/#/guide');
  await expect(page.locator('.guide-row').first()).toBeVisible();
  expect(await page.locator('.guide-row').count()).toBeLessThan(30);
  const focusable = page.locator('.guide-row button').first();
  await focusable.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.guide-row button:focus')).toHaveCount(1);
});
test('browser preview cannot mutate source credentials or start native playback', async ({
  page,
}) => {
  await page.goto('/#/sources');
  await expect(page.getByText('Development preview', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Add source/i })).toBeDisabled();
});
test('browser preview exposes the iptv-org source type without enabling native imports', async ({
  page,
}) => {
  await page.goto('/#/sources');
  await page.getByRole('radio', { name: 'iptv-org public catalogue' }).check();
  await expect(page.getByLabel('Selection method')).toBeVisible();
  await expect(page.getByLabel('Countries', { exact: false }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Add source/i })).toBeDisabled();
  await page.getByRole('radio', { name: 'Own M3U playlist' }).check();
  await expect(page.getByLabel('M3U playlist URL')).toBeVisible();
});
test('player page shows the icon control bar and a readable error in the preview', async ({
  page,
}) => {
  await page.goto('/#/play/10000000-0000-4000-8000-000000000001');
  await expect(page.getByRole('toolbar', { name: 'Playback controls' })).toBeVisible();
  for (const name of ['Play', 'Back 10 seconds', 'Forward 10 seconds', 'Mute', 'Fullscreen'])
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('read-only preview');
  await expect(page.getByRole('button', { name: 'Retry channel' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to channels' }).click();
  await expect(page).toHaveURL(/#\/channels$/);
});
test('Back leaves the search field before it offers to close the application', async ({ page }) => {
  await page.goto('/');
  const search = page.getByPlaceholder('Search your channels');
  await search.focus();
  await expect(search).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(search).not.toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Close IPTV?' })).toBeVisible();
});
test('source removal reports a refusal in its dialog and keeps the filter on another source', async ({
  page,
}) => {
  // The preview cannot remove sources, so answer like the native side, which refuses once.
  await page.addInitScript(() => {
    const removed = '00000000-0000-4000-8000-000000000002';
    let attempts = 0;
    let gone = false;
    const invoke = async (command: string, args: Record<string, unknown>) => {
      if (command === 'remove_source') {
        attempts += 1;
        if (attempts === 1) throw { code: 'BUSY', message: 'Another import is running.' };
        gone = true;
        return null;
      }
      if (command.startsWith('plugin:')) return null;
      const preview = '/src/lib/preview.ts';
      const { previewCommand } = await import(preview);
      const result = await previewCommand(command, args);
      if (command !== 'list_sources' || gone) return result;
      return [...result, { ...result[0], id: removed, name: 'Second source' }];
    };
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: { invoke, transformCallback: () => 0 },
      __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined },
    });
  });
  await page.goto('/');
  await page.getByLabel('Source', { exact: true }).selectOption({ label: 'Development catalogue' });
  await page.getByRole('link', { name: 'Sources' }).click();
  const card = page.getByRole('article').filter({ hasText: 'Second source' });
  await card.getByRole('button', { name: 'Remove' }).click();
  const dialog = page.getByRole('dialog', { name: 'Remove Second source?' });
  const confirm = dialog.getByRole('button', { name: 'Remove source' });
  await confirm.click();
  await expect(dialog.getByRole('alert')).toContainText('Another import is running.');
  await confirm.click();
  await expect(dialog).toHaveCount(0);
  await expect(card).toHaveCount(0);
  await page.getByRole('link', { name: 'Live TV' }).click();
  await expect(page.getByLabel('Source', { exact: true })).toHaveValue(
    '00000000-0000-4000-8000-000000000001',
  );
});
test('filters that find nothing offer to clear them', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.channel-card').first()).toBeVisible();
  const search = page.getByRole('searchbox', { name: 'Search channels' });
  await search.fill('zzzz');
  await expect(page.getByRole('heading', { name: 'No matching channels' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.channel-card').first()).toBeVisible();
  await expect(search).toHaveValue('');
});
test('a right click opens the actions of that channel with the main one focused', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('.channel-card').nth(2).click({ button: 'right' });
  const dialog = page.getByRole('dialog', { name: 'Channel 00003' });
  await expect(dialog.getByRole('button', { name: 'Watch channel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
});
test('phones show two channels per row, a flat country search and a guide with readable cells', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/channels');
  const cards = page.locator('.channel-card');
  await expect(cards.first()).toBeVisible();
  const tops = await cards.evaluateAll((all) =>
    all.slice(0, 3).map((card) => card.getBoundingClientRect().top),
  );
  expect(tops[1]).toBe(tops[0]);
  expect(tops[2]).toBeGreaterThan(tops[0] ?? 0);
  await page.goto('/#/countries');
  await expect(page.locator('.country-card').first()).toBeVisible();
  expect((await page.locator('.country-search').boundingBox())?.height).toBeLessThan(60);
  await page.goto('/#/guide');
  const programme = page.locator('.programme:not(.empty-programme)').nth(1);
  await expect(programme).toBeVisible();
  expect((await programme.boundingBox())?.width).toBeGreaterThan(70);
});
/** Refreshes as a window does that becomes visible again, until the focused button is another one. */
async function refreshAndReplace(page: Page) {
  await page.evaluate(() => {
    document.activeElement?.setAttribute('data-before', '');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('[data-before]')).toHaveCount(0);
}
test('the guide keeps the focus while it loads another time window or refreshes', async ({
  page,
}) => {
  await page.goto('/#/guide');
  const programme = page.locator('.programme:not(.empty-programme)').first();
  await expect(programme).toBeVisible();
  const shown = await page.locator('.guide-times').innerText();
  await programme.focus();
  for (let step = 0; step < 8; step++) await page.keyboard.press('ArrowRight');
  await expect(page.locator('.guide-times')).not.toHaveText(shown);
  await expect(page.locator('.programme:focus')).toHaveCount(1);
  await expect(page.locator('.programme:focus')).not.toHaveClass(/empty-programme/);
  await refreshAndReplace(page);
  await expect(page.locator('.programme:focus')).toHaveCount(1);
});
test('a refresh gives the focus back to the same channel', async ({ page }) => {
  await page.goto('/');
  const card = page.locator('.channel-card[data-channel-index="3"]');
  await card.focus();
  await refreshAndReplace(page);
  await expect(card).toBeFocused();
  // Scrolling it out of sight and back does not lose it either.
  const grid = page.getByRole('region', { name: 'Channel grid' });
  await grid.evaluate((element) => {
    element.scrollTop = 9000;
  });
  await expect(grid).toBeFocused();
  await grid.evaluate((element) => {
    element.scrollTop = 0;
  });
  await expect(card).toBeFocused();
});
test('searching starts at the first result and never takes the focus from the field', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('.channel-card[data-channel-index="3"]').focus();
  const search = page.getByRole('searchbox', { name: 'Search channels' });
  await search.fill('1234');
  await expect(page.locator('.channel-card').first()).toContainText('01234');
  await search.press('Enter');
  await expect(page.locator('.channel-card[data-channel-index="0"]')).toBeFocused();
  await search.fill('');
  await expect(page.locator('.channel-card').first()).toContainText('00001');
  // Looking up the remembered channel takes a moment.
  await page.waitForTimeout(300);
  await expect(search).toBeFocused();
});
test('keys still work after a page opened another one', async ({ page }) => {
  await page.goto('/#/countries');
  await page.locator('.country-card').first().focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/channels$/);
  await expect(page.getByRole('link', { name: 'Live TV' })).toBeFocused();
});
test('the button that clears filters without a match is reachable with keys', async ({ page }) => {
  await page.goto('/');
  const search = page.getByRole('searchbox', { name: 'Search channels' });
  await search.fill('zzzz');
  const clear = page.getByRole('button', { name: 'Clear filters' });
  await expect(clear).toBeVisible();
  await search.press('Enter');
  await expect(clear).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(search).toBeFocused();
});
test('the sources page keeps the focus while it saves and forgets a failure that is over', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const invoke = async (command: string, args: Record<string, unknown>) => {
      if (command === 'list_jobs' && Reflect.get(window, 'down'))
        throw { code: 'DATABASE', message: 'Try again.' };
      if (command === 'save_source') {
        await new Promise((resolve) => setTimeout(resolve, 200));
        return '00000000-0000-4000-8000-000000000002';
      }
      if (command === 'refresh_source') return '30000000-0000-4000-8000-000000000001';
      if (command.startsWith('plugin:')) return null;
      const preview = '/src/lib/preview.ts';
      return (await import(preview)).previewCommand(command, args);
    };
    Object.assign(window, {
      down: true,
      isTauri: true,
      __TAURI_INTERNALS__: { invoke, transformCallback: () => 0 },
      __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined },
    });
  });
  await page.goto('/#/sources');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.evaluate(() => {
    Object.assign(window, { down: false });
  });
  // The page asks again every 1.5 seconds.
  await expect(page.getByRole('alert')).toHaveCount(0);
  const refresh = page.getByRole('article').getByRole('button', { name: 'Refresh' });
  await refresh.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('link', { name: 'Sources' })).toBeFocused();
  await page.getByLabel('Source name').fill('Second source');
  await page.getByLabel('M3U playlist URL').fill('https://provider.example/list.m3u');
  const save = page.locator('form button[type="submit"]');
  await save.focus();
  await page.keyboard.press('Enter');
  await expect(save).toBeDisabled();
  await expect(save).toBeEnabled();
  await expect(save).toBeFocused();
  // It was saved: the form is empty again.
  await expect(page.getByLabel('Source name')).toHaveValue('');
  await expect(page.getByRole('alert')).toHaveCount(0);
});
test('the United Kingdom has its flag under both of its codes', async ({ page }) => {
  // iptv-org lists name the country UK, other playlists GB.
  await page.addInitScript(() => {
    const invoke = async (command: string, args: Record<string, unknown>) => {
      if (command.startsWith('plugin:')) return null;
      const preview = '/src/lib/preview.ts';
      const result = await (await import(preview)).previewCommand(command, args);
      if (command !== 'query_channels') return result;
      const country = (index: number) => (index % 2 ? 'UK' : 'GB');
      return {
        ...result,
        items: result.items.map((item: object, index: number) => ({
          ...item,
          country: country(index),
        })),
      };
    };
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: { invoke, transformCallback: () => 0 },
      __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined },
    });
  });
  await page.goto('/');
  const flag = page.locator('.channel-card .flag');
  await expect(flag.nth(1)).toHaveAttribute('src', '/flags/gb.svg');
  expect(await flag.nth(1).evaluate((image: HTMLImageElement) => image.decode())).toBeUndefined();
  await expect(page.locator('.channel-card .country-fallback')).toHaveCount(0);
});
