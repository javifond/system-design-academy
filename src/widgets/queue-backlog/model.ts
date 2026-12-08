// Lesson 24 widget model: producers, a partitioned topic and one consumer group, second by second.
// A teaching model with illustrative numbers, not a simulation of any particular broker.
//
// Rules, and where they come from:
// - Within a consumer group each partition is read by exactly one consumer (Kafka's documentation),
//   so at most `partitions` consumers have work; the rest sit idle. Derived from that rule, and true
//   of consumer groups only: Kafka 4.2's share groups let more consumers than partitions share work.
// - Keys spread evenly across partitions (a simplification), and partitions are shared out as evenly
//   as possible, so each active consumer holds ⌊p/a⌋ or ⌈p/a⌉ of them.
// - Lag changes each second by what was produced minus what was consumed, and never goes below 0.
// - Wait at the peak is lag ÷ consumption rate: drain arithmetic for a message arriving then,
//   exact while the rate holds. Not Little's law, which uses the arrival rate, on average.

export interface Burst {
  fromSec: number;
  toSec: number;
  producerPerSec: number;
}

export interface QueueInput {
  producerPerSec: number;
  perConsumerPerSec: number;
  partitions: number;
  consumers: number;
  burst: null | Burst;
  durationSec: number;
}

export interface QueuePoint {
  t: number;
  lag: number;
  /** Messages consumed during the second that ends at `t` (0 at t = 0). */
  consumed: number;
}

export interface QueueResult {
  activeConsumers: number;
  idleConsumers: number;
  /** The most the group can consume in a second, when every active consumer has a backlog. */
  consumePerSec: number;
  /** The highest steady producer rate the group keeps up with, given how partitions are shared. */
  keepsUpToPerSec: number;
  series: QueuePoint[];
  peakLag: number;
  /** Seconds from the peak until lag is back to 0; null if it does not get there in the window. */
  drainSec: number | null;
  /** Lag at the peak ÷ messages consumed in the second before it; Infinity if nothing is consumed. */
  waitSecAtPeak: number;
}

/** The burst always runs over this window; only its rate is adjustable. */
export const BURST_WINDOW = { fromSec: 10, toSec: 30 } as const;

type Limit = { min: number; max: number; default: number };
export const LIMITS = {
  producerPerSec: { min: 0, max: 3000, default: 800 },
  perConsumerPerSec: { min: 50, max: 1000, default: 250 },
  partitions: { min: 1, max: 12, default: 8 },
  consumers: { min: 0, max: 12, default: 4 },
  burstPerSec: { min: 0, max: 5000, default: 2000 },
  durationSec: { min: 1, max: 600, default: 180 },
} as const satisfies Record<string, Limit>;

const clamp = (value: number, { min, max }: Limit): number => Math.min(max, Math.max(min, value));
const clampOr = (value: number, limit: Limit): number =>
  Number.isFinite(value) ? clamp(value, limit) : limit.default;
const clampCount = (value: number, limit: Limit): number =>
  Number.isFinite(value) ? clamp(Math.round(value), limit) : limit.default;

export function clampInput(input: QueueInput): QueueInput {
  const durationSec = clampCount(input.durationSec, LIMITS.durationSec);
  const window: Limit = { min: 0, max: LIMITS.durationSec.max, default: 0 };
  let burst: Burst | null = null;
  if (input.burst) {
    const fromSec = clampCount(input.burst.fromSec, window);
    const toSec = clampCount(input.burst.toSec, { ...window, min: fromSec, default: fromSec });
    burst = {
      fromSec,
      toSec,
      producerPerSec: clampOr(input.burst.producerPerSec, LIMITS.burstPerSec),
    };
  }
  return {
    producerPerSec: clampOr(input.producerPerSec, LIMITS.producerPerSec),
    perConsumerPerSec: clampOr(input.perConsumerPerSec, LIMITS.perConsumerPerSec),
    partitions: clampCount(input.partitions, LIMITS.partitions),
    consumers: clampCount(input.consumers, LIMITS.consumers),
    burst,
    durationSec,
  };
}

/** Partitions held by each consumer, in consumer order: ⌈p/a⌉ first, then ⌊p/a⌋, then 0 for idle ones. */
export function assignPartitions(partitions: number, consumers: number): number[] {
  const active = Math.min(partitions, consumers);
  return Array.from({ length: consumers }, (_, i) => {
    if (i >= active) return 0;
    return Math.floor(partitions / active) + (i < partitions % active ? 1 : 0);
  });
}

export function simulate(raw: QueueInput): QueueResult {
  const input = clampInput(raw);
  const { partitions, perConsumerPerSec: capacity, burst } = input;
  const shares = assignPartitions(partitions, input.consumers).filter((n) => n > 0);
  const activeConsumers = shares.length;
  const rateAt = (second: number): number =>
    burst && second >= burst.fromSec && second < burst.toSec
      ? burst.producerPerSec
      : input.producerPerSec;

  // Backlog per active consumer; with no consumer at all, one unread pile.
  const backlog = activeConsumers === 0 ? [0] : shares.map(() => 0);
  const series: QueuePoint[] = [{ t: 0, lag: 0, consumed: 0 }];
  // When the backlog first emptied during the most recent step, as a fraction of that step.
  const emptiedAt: number[] = [];

  for (let t = 1; t <= input.durationSec; t += 1) {
    const produced = rateAt(t - 1);
    let consumed = 0;
    let lastEmptied = 0;
    backlog.forEach((before, i) => {
      if (activeConsumers === 0) {
        backlog[i] = before + produced;
        return;
      }
      const inflow = (produced * (shares[i] ?? 0)) / partitions;
      const used = Math.min(capacity, before + inflow);
      backlog[i] = before + inflow - used;
      consumed += used;
      if (before > 0 && backlog[i] === 0)
        lastEmptied = Math.max(lastEmptied, before / (capacity - inflow));
    });
    emptiedAt[t] = lastEmptied;
    series.push({ t, lag: backlog.reduce((sum, b) => sum + b, 0), consumed });
  }

  const peak = series.reduce(
    (top, point) => (point.lag > top.lag ? point : top),
    series[0] ?? { t: 0, lag: 0, consumed: 0 },
  );
  let drainSec: number | null = peak.lag === 0 ? 0 : null;
  if (peak.lag > 0) {
    const drained = series.find((point) => point.t > peak.t && point.lag === 0);
    if (drained) drainSec = drained.t - 1 + (emptiedAt[drained.t] ?? 1) - peak.t;
  }
  let waitSecAtPeak = 0;
  if (peak.lag > 0)
    waitSecAtPeak = peak.consumed > 0 ? peak.lag / peak.consumed : Number.POSITIVE_INFINITY;

  const busiest = Math.max(0, ...shares);
  return {
    activeConsumers,
    idleConsumers: input.consumers - activeConsumers,
    consumePerSec: activeConsumers * capacity,
    keepsUpToPerSec: busiest === 0 ? 0 : (capacity * partitions) / busiest,
    series,
    peakLag: peak.lag,
    drainSec,
    waitSecAtPeak,
  };
}

export interface Preset {
  id: 'steady' | 'burst' | 'extra-consumers';
  label: string;
  description: string;
  input: QueueInput;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'steady',
    label: 'Steady',
    description:
      'Four consumers can take 1,000 messages a second; producers send 800. The group keeps up and lag stays at zero.',
    input: {
      producerPerSec: 800,
      perConsumerPerSec: 250,
      partitions: 8,
      consumers: 4,
      burst: null,
      durationSec: 180,
    },
  },
  {
    id: 'burst',
    label: 'Burst',
    description:
      'Producers jump to 2,000 a second for 20 seconds. Lag grows by 1,000 a second, then drains at the 200 a second of spare capacity.',
    input: {
      producerPerSec: 800,
      perConsumerPerSec: 250,
      partitions: 8,
      consumers: 4,
      burst: { ...BURST_WINDOW, producerPerSec: 2000 },
      durationSec: 180,
    },
  },
  {
    id: 'extra-consumers',
    label: 'More consumers than partitions',
    description:
      'Producers send 1,200 a second into 4 partitions. Six consumers join, but only four get a partition: lag keeps growing however many you add.',
    input: {
      producerPerSec: 1200,
      perConsumerPerSec: 250,
      partitions: 4,
      consumers: 6,
      burst: null,
      durationSec: 180,
    },
  },
];
