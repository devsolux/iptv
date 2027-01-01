import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CODEC,
  dashErrorCode,
  dashFailure,
  FORMAT,
  LOST,
  mediaFailure,
  POLICY,
  PROTECTED,
  permanentRelayFailure,
  ReconnectBudget,
  relayFailure,
  STOPPED,
  seekableWindow,
  TOO_LARGE,
} from '../../src/lib/playback.ts';

test('relay statuses map to the failure they stand for', () => {
  assert.equal(relayFailure(403), POLICY);
  assert.equal(relayFailure(413), TOO_LARGE);
  assert.equal(relayFailure(415), FORMAT);
  for (const status of [0, 410, 502, 503]) assert.equal(relayFailure(status), LOST);
  assert.ok(permanentRelayFailure(403) && permanentRelayFailure(415));
  assert.ok(
    !permanentRelayFailure(0) && !permanentRelayFailure(410) && !permanentRelayFailure(502),
  );
});

test('dash.js clock and subtitle errors are not fatal', () => {
  // A live MPD whose clock source is unreachable used to stop playback as a codec failure.
  assert.equal(dashFailure(16), null);
  assert.equal(dashFailure(33), null);
  assert.equal(dashFailure(21), null);
  assert.equal(dashFailure(25), LOST);
  assert.equal(dashFailure(27), LOST);
  assert.equal(dashFailure(31), FORMAT);
  assert.equal(dashFailure(35), CODEC);
  assert.equal(dashFailure(24), PROTECTED);
  assert.equal(dashFailure(111), PROTECTED);
  assert.equal(dashFailure(null), FORMAT);
});

test('dash.js error codes are read from object and legacy events', () => {
  assert.equal(dashErrorCode({ error: { code: 16, message: 'sync' } }), 16);
  assert.equal(dashErrorCode({ error: 'download', event: {} }), null);
  assert.equal(dashErrorCode(null), null);
  assert.equal(dashErrorCode({ error: { code: '16' } }), null);
});

test('media element errors keep distinct messages', () => {
  assert.equal(mediaFailure(2), LOST);
  assert.equal(mediaFailure(3), CODEC);
  assert.equal(mediaFailure(4), FORMAT);
  assert.equal(mediaFailure(undefined), STOPPED);
});

test('reconnection is bounded per sliding window', () => {
  const budget = new ReconnectBudget([0, 30, 90], 1000);
  assert.equal(budget.take(0), 0);
  assert.equal(budget.take(100), 30);
  assert.equal(budget.take(200), 90);
  assert.equal(budget.take(300), null);
  // Attempts older than the window no longer count.
  assert.equal(budget.take(1050), 90);
  assert.equal(budget.take(1060), null);
  budget.reset();
  assert.equal(budget.take(1060), 0);
});

test('a continuous live stream without an end has no window to seek in', () => {
  const ranges = (...parts: [number, number][]) => ({
    length: parts.length,
    start: (index: number) => parts[index]?.[0] ?? 0,
    end: (index: number) => parts[index]?.[1] ?? 0,
  });
  assert.equal(seekableWindow(ranges()), null);
  assert.equal(seekableWindow(ranges([0, Infinity])), null);
  assert.deepEqual(seekableWindow(ranges([0, 5], [10, 90])), { start: 10, end: 90 });
});
