import { expect, type Page, test } from '@playwright/test';

declare global {
  interface Window {
    /** The variants in the order the player opened them. */
    opened: number[];
    /** The variants that open, and whether the host is away. */
    host: { working: number[]; down: boolean };
  }
}

/** The preview has no streams, so answer like the native side. The media itself never loads. */
async function nativeStreams(page: Page, variants: number, working: number[]) {
  await page.route('http://127.0.0.1:4321/media/**', () => undefined);
  await page.addInitScript(
    ({ variants, working }) => {
      window.opened = [];
      window.host = { working, down: false };
      const uuid = (number: number) =>
        `20000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
      const invoke = async (command: string, args: Record<string, unknown>) => {
        if (command === 'open_playback') {
          const variant = Number(args.variant);
          window.opened.push(variant);
          const refused = window.host.down || !window.host.working.includes(variant);
          await new Promise((resolve) => setTimeout(resolve, 30));
          if (refused) throw { code: 'STREAM', message: 'The stream host did not respond.' };
          return {
            sessionId: uuid(window.opened.length),
            channelId: args.channelId,
            title: 'Channel 00001',
            url: `http://127.0.0.1:4321/media/${variant}`,
            kind: 'progressive',
            native: false,
            variants,
          };
        }
        if (command === 'close_playback' || command.startsWith('plugin:')) return null;
        const preview = '/src/lib/preview.ts';
        const result = await (await import(preview)).previewCommand(command, args);
        if (command !== 'query_channels') return result;
        return { ...result, items: result.items.map((item: object) => ({ ...item, variants })) };
      };
      Object.assign(window, {
        isTauri: true,
        __TAURI_INTERNALS__: { invoke, transformCallback: () => 0 },
        __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined },
      });
    },
    { variants, working },
  );
}
/** What the browser reports for a stream that starts, or breaks with a media error. */
const report = (page: Page, event: 'playing' | 'error', code = 0) =>
  page.locator('video').evaluate(
    (video, { event, code }) => {
      if (code) Object.defineProperty(video, 'error', { configurable: true, value: { code } });
      video.dispatchEvent(new Event(event));
    },
    { event, code },
  );
const opened = (page: Page) => page.evaluate(() => window.opened);
const firstCard = (page: Page) => page.locator('.channel-card').first();

test('every variant gets its turn until one plays', async ({ page }) => {
  await nativeStreams(page, 4, [1]);
  await page.goto('/');
  await firstCard(page).click();
  await expect(page.getByText('Trying stream 2 of 4', { exact: false })).toBeVisible();
  await expect(page.locator('#player-focus')).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
  // The development build opens the first one twice.
  expect((await opened(page)).filter((variant) => variant > 0)).toEqual([1]);
});
test('a stream that played is reopened until its host is back', async ({ page }) => {
  await nativeStreams(page, 2, [0, 1]);
  await page.goto('/');
  await firstCard(page).click();
  await expect(page.locator('#player-focus')).toBeEnabled();
  await report(page, 'playing');
  await page.evaluate(() => {
    window.opened = [];
    window.host.down = true;
  });
  await report(page, 'error', 2);
  await expect(page.getByText('Reconnecting to the stream', { exact: false })).toBeVisible();
  await expect.poll(() => opened(page)).toEqual([0]);
  await page.evaluate(() => {
    window.host.down = false;
  });
  // The next attempt waits some seconds and stays with the variant that played.
  await expect.poll(() => opened(page), { timeout: 10_000 }).toEqual([0, 0]);
  await expect(page.locator('#player-focus')).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
test('a damaged segment reopens a stream that played, and ends one that never did', async ({
  page,
}) => {
  await nativeStreams(page, 1, [0]);
  await page.goto('/');
  await firstCard(page).click();
  await expect(page.locator('#player-focus')).toBeEnabled();
  await report(page, 'error', 3);
  await expect(page.getByRole('alert')).toContainText('cannot decode');
  await page.getByRole('button', { name: 'Retry channel' }).click();
  await expect(page.locator('#player-focus')).toBeEnabled();
  await page.evaluate(() => {
    window.opened = [];
  });
  await report(page, 'playing');
  await report(page, 'error', 3);
  await expect.poll(() => opened(page)).toEqual([0]);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
test('keys reach the player and its error message without a click', async ({ page }) => {
  await nativeStreams(page, 1, [0]);
  await page.goto('/');
  await firstCard(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#player-focus')).toBeFocused();
  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Unmute' })).toBeVisible();
  // Space presses the focused button, here the mute button, and not always the play button.
  await page.getByRole('button', { name: 'Unmute' }).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Mute', exact: true })).toBeFocused();
  await report(page, 'error', 3);
  await expect(page.getByRole('button', { name: 'Retry channel' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#player-focus')).toBeFocused();
});
test('the volume comes back after the slider was at zero', async ({ page }) => {
  await nativeStreams(page, 1, [0]);
  await page.goto('/');
  await firstCard(page).click();
  await expect(page.locator('#player-focus')).toBeEnabled();
  const slider = page.getByRole('slider', { name: 'Volume' });
  await slider.fill('0.4');
  await slider.fill('0');
  await page.getByRole('button', { name: 'Unmute' }).click();
  await expect(slider).toHaveValue('0.4');
});
test('one Back leaves the guide, however many channels were watched from it', async ({ page }) => {
  await nativeStreams(page, 1, [0]);
  await page.goto('/');
  await page.getByRole('link', { name: 'TV guide' }).click();
  for (let channel = 0; channel < 3; channel++) {
    await page.locator('.guide-channel').nth(channel).click();
    await expect(page.locator('#player-focus')).toBeEnabled();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/#\/guide$/);
  }
  await expect(page.locator('.guide-row').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/channels$/);
});
