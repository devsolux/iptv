import { expect, test } from '@playwright/test';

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
