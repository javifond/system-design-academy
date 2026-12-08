import { describe, expect, test } from 'vitest';
import {
  BURST_WINDOW,
  LIMITS,
  PRESETS,
  assignPartitions,
  clampInput,
  simulate,
  type QueueInput,
} from './model';

const base: QueueInput = {
  producerPerSec: 800,
  perConsumerPerSec: 250,
  partitions: 8,
  consumers: 4,
  burst: null,
  durationSec: 180,
};
const run = (patch: Partial<QueueInput>) => simulate({ ...base, ...patch });
const burst = (producerPerSec: number) => ({ ...BURST_WINDOW, producerPerSec });
const lagAt = (result: ReturnType<typeof simulate>, t: number): number | undefined =>
  result.series.find((point) => point.t === t)?.lag;

describe('worked examples', () => {
  test('four consumers at 250 msg/s keep up with 800 msg/s: no lag at all', () => {
    const result = run({});
    expect(result.activeConsumers).toBe(4);
    expect(result.idleConsumers).toBe(0);
    expect(result.consumePerSec).toBe(1000);
    expect(result.peakLag).toBe(0);
    expect(result.series.every((point) => point.lag === 0)).toBe(true);
    expect(result.drainSec).toBe(0);
    expect(result.waitSecAtPeak).toBe(0);
  });

  test('a 20 s burst at 2,000 msg/s builds 1,000 messages of lag a second, then drains at 200 a second', () => {
    const result = run({ burst: burst(2000) });
    expect(BURST_WINDOW).toEqual({ fromSec: 10, toSec: 30 });
    expect(lagAt(result, 10)).toBe(0);
    expect(lagAt(result, 11)).toBe(1000);
    expect(lagAt(result, 30)).toBe(20_000);
    expect(result.peakLag).toBe(20_000);
    expect(lagAt(result, 31)).toBe(19_800);
    expect(lagAt(result, 130)).toBe(0);
    expect(result.drainSec).toBe(100);
  });

  test('wait at the peak is lag divided by the consumption rate then (drain arithmetic)', () => {
    expect(run({ burst: burst(2000) }).waitSecAtPeak).toBe(20);
  });

  test('a drain that ends mid-second is timed exactly', () => {
    // 20,000 messages drained at 1,000 − 850 = 150 a second: 133⅓ s.
    const result = run({ producerPerSec: 850, burst: burst(2000) });
    expect(result.drainSec).toBeCloseTo(400 / 3, 9);
  });

  test('partitions that do not divide evenly overload the consumers holding more of them', () => {
    // 6 partitions over 4 consumers: 2, 2, 1, 1. Each partition gets 150 msg/s, so the two
    // consumers with two partitions receive 300 msg/s against a capacity of 250.
    expect(assignPartitions(6, 4)).toEqual([2, 2, 1, 1]);
    const result = run({ partitions: 6, producerPerSec: 900 });
    expect(result.consumePerSec).toBe(1000);
    expect(result.keepsUpToPerSec).toBe(750);
    expect(lagAt(result, 1)).toBe(100);
    expect(lagAt(result, 10)).toBe(1000);
    expect(result.drainSec).toBeNull();
  });
});

describe('boundaries', () => {
  test('consumers beyond the partition count sit idle and add nothing', () => {
    const four = run({ partitions: 4, consumers: 4, producerPerSec: 1200 });
    const six = run({ partitions: 4, consumers: 6, producerPerSec: 1200 });
    expect(six.activeConsumers).toBe(4);
    expect(six.idleConsumers).toBe(2);
    expect(six.consumePerSec).toBe(1000);
    expect(six.series).toEqual(four.series);
    expect(assignPartitions(4, 6)).toEqual([1, 1, 1, 1, 0, 0]);
  });

  test('a producer exactly as fast as the group keeps lag flat', () => {
    const steady = run({ producerPerSec: 1000 });
    expect(steady.series.every((point) => point.lag === 0)).toBe(true);

    const afterBurst = run({ producerPerSec: 1000, burst: burst(2000) });
    expect(afterBurst.peakLag).toBe(20_000);
    for (const point of afterBurst.series)
      if (point.t >= BURST_WINDOW.toSec) expect(point.lag).toBe(20_000);
    expect(afterBurst.drainSec).toBeNull();
  });

  test('after a burst ends, lag falls by capacity minus producer rate each second and stops at zero', () => {
    const result = run({ producerPerSec: 700, burst: burst(1500) });
    // Burst: +500 a second for 20 s = 10,000. Drain: 1,000 − 700 = 300 a second.
    expect(result.peakLag).toBe(10_000);
    for (let t = BURST_WINDOW.toSec + 1; t <= 180; t += 1) {
      const before = lagAt(result, t - 1) ?? Number.NaN;
      const after = lagAt(result, t) ?? Number.NaN;
      expect(after).toBe(Math.max(0, before - 300));
    }
    expect(result.drainSec).toBeCloseTo(10_000 / 300, 9);
  });

  test('zero consumers: everything produced is lag, nothing drains, the wait is unbounded', () => {
    const result = run({ consumers: 0 });
    expect(result.activeConsumers).toBe(0);
    expect(result.idleConsumers).toBe(0);
    expect(result.consumePerSec).toBe(0);
    expect(result.keepsUpToPerSec).toBe(0);
    expect(lagAt(result, 180)).toBe(800 * 180);
    expect(result.drainSec).toBeNull();
    expect(result.waitSecAtPeak).toBe(Number.POSITIVE_INFINITY);
  });

  test('zero consumers and nothing produced: no lag and no wait', () => {
    const result = run({ consumers: 0, producerPerSec: 0 });
    expect(result.peakLag).toBe(0);
    expect(result.drainSec).toBe(0);
    expect(result.waitSecAtPeak).toBe(0);
  });

  test('a burst still running when the window ends never drains', () => {
    const result = run({ burst: burst(2000), durationSec: 20 });
    expect(result.peakLag).toBe(10_000);
    expect(result.drainSec).toBeNull();
  });
});

describe('invariants over a grid', () => {
  test('lag never negative, consumption within capacity, messages conserved, idle = consumers − partitions', () => {
    for (const producerPerSec of [0, 300, 1000, 2500])
      for (const perConsumerPerSec of [50, 250, 900])
        for (const partitions of [1, 3, 6, 8, 12])
          for (const consumers of [0, 1, 4, 7, 12])
            for (const burstRate of [null, 0, 4000]) {
              const input: QueueInput = {
                producerPerSec,
                perConsumerPerSec,
                partitions,
                consumers,
                burst: burstRate === null ? null : burst(burstRate),
                durationSec: 90,
              };
              const result = simulate(input);
              expect(result.activeConsumers).toBe(Math.min(consumers, partitions));
              expect(result.idleConsumers).toBe(Math.max(0, consumers - partitions));
              expect(result.consumePerSec).toBe(result.activeConsumers * perConsumerPerSec);
              expect(result.series).toHaveLength(91);
              expect(result.series[0]).toEqual({ t: 0, lag: 0, consumed: 0 });
              for (let i = 1; i < result.series.length; i += 1) {
                const point = result.series[i];
                const previous = result.series[i - 1];
                if (!point || !previous) throw new Error('missing point');
                const rate =
                  input.burst &&
                  point.t - 1 >= input.burst.fromSec &&
                  point.t - 1 < input.burst.toSec
                    ? input.burst.producerPerSec
                    : producerPerSec;
                expect(point.lag).toBeGreaterThanOrEqual(0);
                expect(point.consumed).toBeGreaterThanOrEqual(0);
                expect(point.consumed).toBeLessThanOrEqual(result.consumePerSec + 1e-9);
                expect(point.lag).toBeCloseTo(previous.lag + rate - point.consumed, 6);
              }
              expect(result.peakLag).toBe(Math.max(...result.series.map((p) => p.lag)));
              expect(Number.isNaN(result.waitSecAtPeak)).toBe(false);
              if (result.drainSec !== null) expect(result.drainSec).toBeGreaterThanOrEqual(0);
            }
  });

  test('each active consumer gets ⌊p/a⌋ or ⌈p/a⌉ partitions and every partition has one owner', () => {
    for (let partitions = 1; partitions <= 12; partitions += 1)
      for (let consumers = 0; consumers <= 12; consumers += 1) {
        const shares = assignPartitions(partitions, consumers);
        expect(shares).toHaveLength(consumers);
        const active = shares.filter((n) => n > 0);
        expect(active).toHaveLength(Math.min(consumers, partitions));
        if (consumers > 0) expect(shares.reduce((sum, n) => sum + n, 0)).toBe(partitions);
        if (active.length > 0)
          expect(Math.max(...active) - Math.min(...active)).toBeLessThanOrEqual(1);
      }
  });
});

describe('input clamping', () => {
  test('pulls numbers into the slider ranges and rounds counts to whole numbers', () => {
    const clamped = clampInput({
      ...base,
      producerPerSec: -5,
      perConsumerPerSec: 1e9,
      partitions: 3.6,
      consumers: 99,
      burst: { fromSec: -3, toSec: 1e9, producerPerSec: 1e9 },
      durationSec: 1e9,
    });
    expect(clamped.producerPerSec).toBe(LIMITS.producerPerSec.min);
    expect(clamped.perConsumerPerSec).toBe(LIMITS.perConsumerPerSec.max);
    expect(clamped.partitions).toBe(4);
    expect(clamped.consumers).toBe(LIMITS.consumers.max);
    expect(clamped.burst).toEqual({
      fromSec: 0,
      toSec: LIMITS.durationSec.max,
      producerPerSec: LIMITS.burstPerSec.max,
    });
    expect(clamped.durationSec).toBe(LIMITS.durationSec.max);
  });

  test('replaces numbers that are not finite with defaults', () => {
    const clamped = clampInput({
      ...base,
      producerPerSec: Number.NaN,
      perConsumerPerSec: Number.POSITIVE_INFINITY,
      partitions: Number.NaN,
      consumers: Number.NaN,
      durationSec: Number.NaN,
    });
    expect(clamped.producerPerSec).toBe(LIMITS.producerPerSec.default);
    expect(clamped.perConsumerPerSec).toBe(LIMITS.perConsumerPerSec.default);
    expect(clamped.partitions).toBe(LIMITS.partitions.default);
    expect(clamped.consumers).toBe(LIMITS.consumers.default);
    expect(clamped.durationSec).toBe(LIMITS.durationSec.default);
  });

  test('simulate clamps its input', () => {
    expect(run({ consumers: -2 }).activeConsumers).toBe(0);
    expect(run({ partitions: 0 }).activeConsumers).toBe(1);
  });
});

describe('presets', () => {
  const byId = Object.fromEntries(PRESETS.map((p) => [p.id, simulate(p.input)]));

  test('steady keeps up: no lag', () => {
    expect(byId['steady']?.peakLag).toBe(0);
  });

  test('burst builds lag, then drains inside the window', () => {
    const result = byId['burst'];
    expect(result?.peakLag).toBeGreaterThan(0);
    expect(result?.drainSec).not.toBeNull();
    expect(result?.series.at(-1)?.lag).toBe(0);
  });

  test('more consumers than partitions: some idle, lag keeps growing, one more consumer changes nothing', () => {
    const preset = PRESETS.find((p) => p.id === 'extra-consumers');
    if (!preset) throw new Error('preset missing');
    const result = simulate(preset.input);
    expect(result.idleConsumers).toBeGreaterThan(0);
    expect(result.drainSec).toBeNull();
    expect(result.series.at(-1)?.lag).toBeGreaterThan(0);
    const more = simulate({ ...preset.input, consumers: preset.input.consumers + 1 });
    expect(more.series).toEqual(result.series);
  });

  test('every preset is already inside the slider ranges', () => {
    for (const preset of PRESETS) expect(clampInput(preset.input)).toEqual(preset.input);
  });
});
