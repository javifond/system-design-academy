export interface LifecycleInput {
  dnsMs: number;
  rttMs: number;
  serverMs: number;
  tls: '1.3' | '1.2';
  /** Reused connection with DNS cached: no DNS lookup, TCP or TLS handshake. */
  warm: boolean;
}

export const DEFAULT_INPUT: LifecycleInput = {
  dnsMs: 50,
  rttMs: 95,
  serverMs: 50,
  tls: '1.3',
  warm: false,
};

export type SegmentId = 'dns' | 'tcp' | 'tls' | 'request' | 'server' | 'response';

export interface Segment {
  id: SegmentId;
  startMs: number;
  endMs: number;
}

const nonNegative = (ms: number): number => (Number.isFinite(ms) ? Math.max(0, ms) : 0);

/** Illustrative timeline of one HTTPS request; each handshake costs whole round trips. */
export function lifecycle(input: LifecycleInput): { segments: Segment[]; totalMs: number } {
  const rtt = nonNegative(input.rttMs);
  const durations: [SegmentId, number][] = [
    ...(input.warm
      ? []
      : ([
          ['dns', nonNegative(input.dnsMs)],
          ['tcp', rtt],
          ['tls', input.tls === '1.3' ? rtt : 2 * rtt],
        ] satisfies [SegmentId, number][])),
    ['request', rtt / 2],
    ['server', nonNegative(input.serverMs)],
    ['response', rtt / 2],
  ];

  const segments: Segment[] = [];
  let at = 0;
  for (const [id, ms] of durations) {
    segments.push({ id, startMs: at, endMs: at + ms });
    at += ms;
  }
  return { segments, totalMs: at };
}
