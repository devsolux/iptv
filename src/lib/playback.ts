/** Player failure messages and recovery rules shared by the desktop engines. */
import type { Text } from './i18n/catalog.ts';

export const CODEC: Text = { key: 'playback.codec' };
export const FORMAT: Text = { key: 'playback.format' };
export const LOST: Text = { key: 'playback.lost' };
export const POLICY: Text = { key: 'playback.policy' };
export const PROTECTED: Text = { key: 'playback.protected' };
export const STOPPED: Text = { key: 'playback.stopped' };
export const TOO_LARGE: Text = { key: 'playback.tooLarge' };

/**
 * Message for a failed relay request, keyed by its HTTP status. The relay answers 415 for
 * manifests it cannot rewrite (DRM, variables), 403 for addresses the source policy rejects
 * and 413 for oversized playlists; anything else is the upstream host or the connection.
 */
export function relayFailure(status: number): Text {
  switch (status) {
    case 403:
      return POLICY;
    case 413:
      return TOO_LARGE;
    case 415:
      return FORMAT;
    default:
      return LOST;
  }
}

/** A relay failure that another attempt cannot fix. */
export function permanentRelayFailure(status: number): boolean {
  return status === 403 || status === 413 || status === 415;
}

/** dash.js error codes, from `MediaPlayerErrors` in dash.js 5. */
const DASH_IGNORED = new Set([
  16, // TIME_SYNC_FAILED: the player falls back to the device clock.
  21, // REMOVE_ERROR: buffer pruning failed; playback continues.
  33, // TIMED_TEXT_ERROR_ID_PARSE: only the subtitles are lost.
]);
const DASH_NETWORK = new Set([11, 12, 15, 17, 18, 19, 25, 26, 27, 28, 29]);
const DASH_FORMAT = new Set([10, 31, 32, 34]);
const DASH_CODEC = new Set([20, 22, 23, 35]);

/** The numeric code of a dash.js ERROR event, whose `error` may also be a legacy string. */
export function dashErrorCode(event: unknown): number | null {
  if (typeof event !== 'object' || event === null || !('error' in event)) return null;
  const error = (event as { error: unknown }).error;
  if (typeof error !== 'object' || error === null || !('code' in error)) return null;
  const code = (error as { code: unknown }).code;
  return typeof code === 'number' ? code : null;
}

/**
 * Message for a dash.js ERROR event, or `null` when the event is not fatal. dash.js reports
 * clock synchronisation and subtitle problems through the same event as fatal failures.
 */
export function dashFailure(code: number | null): Text | null {
  if (code === null) return FORMAT;
  if (DASH_IGNORED.has(code)) return null;
  if (DASH_NETWORK.has(code)) return LOST;
  if (DASH_FORMAT.has(code)) return FORMAT;
  if (DASH_CODEC.has(code)) return CODEC;
  if (code === 24 || (code >= 100 && code < 200)) return PROTECTED;
  return FORMAT;
}

/** Message for an HTMLMediaElement error code. */
export function mediaFailure(code: number | undefined): Text {
  switch (code) {
    case 2:
      return LOST;
    case 3:
      return CODEC;
    case 4:
      return FORMAT;
    default:
      return STOPPED;
  }
}

/**
 * The last part of a stream the player can jump to. Chromium reports an endless one for a
 * continuous live stream; that has no live edge to measure from, and seeking to it throws.
 */
export function seekableWindow(
  ranges: Pick<TimeRanges, 'length' | 'start' | 'end'>,
): { start: number; end: number } | null {
  if (!ranges.length) return null;
  const start = ranges.start(ranges.length - 1);
  const end = ranges.end(ranges.length - 1);
  return Number.isFinite(start) && Number.isFinite(end) ? { start, end } : null;
}

/**
 * Bounds automatic reconnection of a stream that was playing: one attempt per entry of `delays`
 * in a sliding `windowMs`, so a stream that drops now and then keeps recovering while one that
 * fails repeatedly surfaces its error. The first attempt is immediate, because many hosts close
 * live connections regularly; the others give a short outage time to end.
 */
export class ReconnectBudget {
  private attempts: number[] = [];
  private readonly delays: readonly number[];
  private readonly windowMs: number;
  constructor(delays: readonly number[] = [0, 3_000, 9_000], windowMs = 120_000) {
    this.delays = delays;
    this.windowMs = windowMs;
  }
  /** Milliseconds to wait before the next attempt, or `null` when none is left. */
  take(now: number): number | null {
    this.attempts = this.attempts.filter((time) => now - time < this.windowMs);
    const delay = this.delays[this.attempts.length];
    if (delay === undefined) return null;
    this.attempts.push(now);
    return delay;
  }
  reset() {
    this.attempts = [];
  }
}
