import { describe, expect, test } from 'vitest';
import { DEFAULT_INPUT, lifecycle } from './model';

describe('lifecycle', () => {
  test('cold TLS 1.3 request with the default inputs takes 385 ms', () => {
    const { segments, totalMs } = lifecycle(DEFAULT_INPUT);
    expect(totalMs).toBe(385);
    expect(segments).toEqual([
      { id: 'dns', startMs: 0, endMs: 50 },
      { id: 'tcp', startMs: 50, endMs: 145 },
      { id: 'tls', startMs: 145, endMs: 240 },
      { id: 'request', startMs: 240, endMs: 287.5 },
      { id: 'server', startMs: 287.5, endMs: 337.5 },
      { id: 'response', startMs: 337.5, endMs: 385 },
    ]);
  });

  test('a warm connection skips DNS, TCP and TLS', () => {
    const { segments, totalMs } = lifecycle({ ...DEFAULT_INPUT, warm: true });
    expect(totalMs).toBe(145);
    expect(segments).toEqual([
      { id: 'request', startMs: 0, endMs: 47.5 },
      { id: 'server', startMs: 47.5, endMs: 97.5 },
      { id: 'response', startMs: 97.5, endMs: 145 },
    ]);
  });

  test('TLS 1.2 adds a second handshake round trip', () => {
    expect(lifecycle({ ...DEFAULT_INPUT, tls: '1.2' }).totalMs).toBe(480);
  });

  test('negative inputs are clamped to 0', () => {
    const dns = lifecycle({ ...DEFAULT_INPUT, dnsMs: -10 }).segments.find((s) => s.id === 'dns');
    expect(dns).toEqual({ id: 'dns', startMs: 0, endMs: 0 });
    expect(lifecycle({ ...DEFAULT_INPUT, rttMs: -5, serverMs: -1, dnsMs: -1 }).totalMs).toBe(0);
  });
});
