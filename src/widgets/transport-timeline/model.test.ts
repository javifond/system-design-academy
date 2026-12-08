import { describe, expect, test } from 'vitest';
import { LIMITS, TRANSPORTS, clampInput, simulate, type TimelineInput } from './model';
import { CLIENT_MESSAGES, PRESETS } from './copy';

const base: TimelineInput = {
  windowMs: 10_000,
  rttMs: 100,
  pollIntervalMs: 5000,
  longPollTimeoutMs: 30_000,
  serverEvents: [2000],
  clientMessages: [],
};
const delivered = (id: (typeof TRANSPORTS)[number], input: TimelineInput) =>
  simulate(id, input).deliveries.map((d) => d.deliveredMs);

describe('one event at 2 s, polling every 5 s, 100 ms round trip', () => {
  test('short polling: one empty poll, then the next poll carries the event at 5.1 s', () => {
    const result = simulate('short-poll', base);
    expect(result.requests).toBe(2);
    expect(result.emptyResponses).toBe(1);
    expect(result.deliveries).toEqual([{ eventMs: 2000, deliveredMs: 5100 }]);
    expect(result.meanDelayMs).toBe(3100);
  });

  test('long polling: the held request answers as the event happens, 50 ms later on screen', () => {
    const result = simulate('long-poll', base);
    expect(result.deliveries).toEqual([{ eventMs: 2000, deliveredMs: 2050 }]);
    // The client re-asks at once; that request is still held open when the window ends.
    expect(result.requests).toBe(2);
    expect(result.emptyResponses).toBe(0);
    expect(result.marks.some((m) => m.kind === 'empty')).toBe(false);
  });

  test('SSE and WebSocket push the event half a round trip after it happens, over one request', () => {
    for (const id of ['sse', 'websocket'] as const) {
      const result = simulate(id, base);
      expect(result.deliveries).toEqual([{ eventMs: 2000, deliveredMs: 2050 }]);
      expect(result.requests).toBe(1);
      expect(result.emptyResponses).toBe(0);
    }
  });
});

describe('batching and timeouts', () => {
  test('long polling sends simultaneous events together and picks up the next on the new request', () => {
    expect(delivered('long-poll', { ...base, serverEvents: [5000, 5000, 5100] })).toEqual([
      5050, 5050, 5150,
    ]);
  });

  test('short polling delivers everything that happened since the last poll in one response', () => {
    const result = simulate('short-poll', { ...base, serverEvents: [1000, 2000, 3000] });
    expect(result.deliveries.map((d) => d.deliveredMs)).toEqual([5100, 5100, 5100]);
    expect(result.marks.filter((m) => m.kind === 'response')).toHaveLength(1);
  });

  test('a long poll with no event returns empty at the timeout and the client asks again', () => {
    const result = simulate('long-poll', {
      ...base,
      windowMs: 3000,
      longPollTimeoutMs: 1000,
      serverEvents: [2500],
    });
    expect(result.deliveries).toEqual([{ eventMs: 2500, deliveredMs: 2550 }]);
    // Two empty timeouts, the request that carries the event, then one still open at the end.
    expect(result.requests).toBe(4);
    expect(result.emptyResponses).toBe(2);
  });

  test('a poll whose empty answer would land after the window is left open, not counted empty', () => {
    const result = simulate('short-poll', { ...base, rttMs: 1000, pollIntervalMs: 4600 });
    // Polls at 0 (empty at 1 s), 4.6 s (event at 5.6 s), 9.2 s (answer would land at 10.2 s).
    expect(result.requests).toBe(3);
    expect(result.emptyResponses).toBe(1);
    expect(Math.max(...result.marks.map((m) => m.atMs))).toBeLessThanOrEqual(10_000);
  });

  test('an event before the stream is open waits for it', () => {
    for (const id of ['sse', 'websocket'] as const) {
      expect(delivered(id, { ...base, serverEvents: [10] })).toEqual([100]);
    }
  });
});

describe('client messages', () => {
  test('each client message is an extra HTTP request, except over a WebSocket', () => {
    const input = { ...base, clientMessages: [4000] };
    expect(simulate('short-poll', input).requests).toBe(simulate('short-poll', base).requests + 1);
    expect(simulate('long-poll', input).requests).toBe(simulate('long-poll', base).requests + 1);
    expect(simulate('sse', input).requests).toBe(2);
    const ws = simulate('websocket', input);
    expect(ws.requests).toBe(1);
    expect(ws.marks.filter((m) => m.kind === 'send').map((m) => m.atMs)).toEqual([4000]);
  });

  test('a WebSocket message sent before the socket opens goes once it is open', () => {
    const ws = simulate('websocket', { ...base, clientMessages: [20] });
    expect(ws.marks.find((m) => m.kind === 'send')?.atMs).toBe(100);
  });
});

describe('clampInput', () => {
  test('out-of-range and non-finite numbers fall back to the limits', () => {
    const clamped = clampInput({
      windowMs: Number.POSITIVE_INFINITY,
      rttMs: -5,
      pollIntervalMs: 1,
      longPollTimeoutMs: Number.NaN,
      serverEvents: [],
      clientMessages: [],
    });
    expect(clamped.rttMs).toBe(LIMITS.rttMs.min);
    expect(clamped.pollIntervalMs).toBe(LIMITS.pollIntervalMs.min);
    expect(clamped.longPollTimeoutMs).toBe(LIMITS.longPollTimeoutMs.default);
    expect(clamped.windowMs).toBe(LIMITS.windowMs.default);
  });

  test('events outside the window or not finite are dropped, the rest sorted', () => {
    const clamped = clampInput({
      ...base,
      serverEvents: [9000, -1, Number.NaN, 3000, 10_000],
      clientMessages: [12_000, 1],
    });
    expect(clamped.serverEvents).toEqual([3000, 9000]);
    expect(clamped.clientMessages).toEqual([1]);
  });
});

describe('invariants across presets and slider extremes', () => {
  const extremes = (key: 'rttMs' | 'pollIntervalMs' | 'longPollTimeoutMs') => [
    LIMITS[key].min,
    LIMITS[key].max,
  ];
  test('every event is delivered exactly once, never before it happens, with finite numbers', () => {
    for (const preset of PRESETS) {
      for (const rttMs of extremes('rttMs')) {
        for (const pollIntervalMs of extremes('pollIntervalMs')) {
          for (const longPollTimeoutMs of extremes('longPollTimeoutMs')) {
            for (const clientMessages of [[], CLIENT_MESSAGES]) {
              const input = {
                windowMs: preset.windowMs,
                rttMs,
                pollIntervalMs,
                longPollTimeoutMs,
                serverEvents: preset.events,
                clientMessages,
              };
              for (const id of TRANSPORTS) {
                const result = simulate(id, input);
                const label = `${preset.id} ${id} rtt=${String(rttMs)} poll=${String(pollIntervalMs)} lp=${String(longPollTimeoutMs)}`;
                expect(
                  result.deliveries.map((d) => d.eventMs),
                  label,
                ).toEqual(clampInput(input).serverEvents);
                for (const d of result.deliveries)
                  expect(d.deliveredMs, label).toBeGreaterThanOrEqual(d.eventMs);
                for (const n of [
                  result.meanDelayMs,
                  result.maxDelayMs,
                  result.endMs,
                  ...result.marks.map((m) => m.atMs),
                ]) {
                  expect(Number.isFinite(n), label).toBe(true);
                }
                expect(result.requests, label).toBeGreaterThanOrEqual(1);
                // Nothing is counted that the lane cannot draw: marks stay within the window or the last delivery.
                const drawnTo = Math.max(
                  preset.windowMs,
                  ...result.deliveries.map((d) => d.deliveredMs),
                );
                for (const m of result.marks)
                  expect(m.atMs, `${label} ${m.kind}`).toBeLessThanOrEqual(drawnTo);
              }
            }
          }
        }
      }
    }
  });
});
