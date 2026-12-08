import { describe, expect, test } from 'vitest';
import {
  composite,
  downtime,
  formatDuration,
  formatPercent,
  stageAvailability,
  toFraction,
} from './model';

describe('availability calculator', () => {
  test('downtime allowed per period', () => {
    expect(downtime(0.999, 'year')).toBeCloseTo(31_536);
    expect(downtime(0.999, 'month')).toBeCloseTo(2_628);
    expect(downtime(0.999, 'week')).toBeCloseTo(604.8);
    expect(downtime(1, 'day')).toBe(0);
  });

  test('durations read as the two largest units', () => {
    expect(formatDuration(downtime(0.99, 'year'))).toBe('3 d 16 h');
    expect(formatDuration(downtime(0.999, 'year'))).toBe('8 h 46 min');
    expect(formatDuration(downtime(0.999, 'month'))).toBe('43 min 48 s');
    expect(formatDuration(downtime(0.9999, 'year'))).toBe('52 min 34 s');
    expect(formatDuration(downtime(0.99999, 'year'))).toBe('5 min 15 s');
    expect(formatDuration(downtime(0.99999, 'week'))).toBe('6 s');
    expect(formatDuration(0.4)).toBe('under 1 s');
    expect(formatDuration(0)).toBe('none');
  });

  test('stages in series multiply; replicas in a stage fail only together', () => {
    expect(
      composite([
        { availability: 99.9, replicas: 1 },
        { availability: 99.9, replicas: 1 },
        { availability: 99.9, replicas: 1 },
      ]),
    ).toBeCloseTo(0.997003, 6);
    expect(stageAvailability(99, 2)).toBeCloseTo(0.9999, 10);
    expect(composite([])).toBe(1);
  });

  test('percentages never round up to a better figure', () => {
    expect(formatPercent(0.997003)).toBe('99.7003%');
    expect(formatPercent(0.99999999)).toBe('99.9999%');
    expect(formatPercent(0.9999)).toBe('99.99%');
    expect(formatPercent(1)).toBe('100%');
  });

  test('floating-point error does not knock a typed figure down a step', () => {
    // 1 − (1 − 0.9999) is 0.99989999…, which a plain floor shows as 99.9899%.
    expect(formatPercent(stageAvailability(99.99, 1))).toBe('99.99%');
    expect(formatPercent(stageAvailability(99.95, 1))).toBe('99.95%');
    expect(formatPercent(0.99999999)).toBe('99.9999%');
  });

  test('anything short of 100% never displays as 100%', () => {
    expect(formatPercent(stageAvailability(99.9, 5))).toBe('99.9999%');
    expect(formatPercent(stageAvailability(99.9, 9))).toBe('99.9999%');
    expect(formatPercent(stageAvailability(100, 1))).toBe('100%');
  });

  test('out-of-range and empty inputs are clamped, never NaN', () => {
    expect(toFraction(Number.NaN)).toBe(0);
    expect(toFraction(120)).toBe(1);
    expect(toFraction(-5)).toBe(0);
    expect(stageAvailability(99, 0)).toBeCloseTo(0.99);
    expect(stageAvailability(99, Number.NaN)).toBeCloseTo(0.99);
    expect(stageAvailability(99, 1e9)).toBeGreaterThan(0.99);
    expect(
      Number.isFinite(
        composite([{ availability: Number.NaN, replicas: Number.POSITIVE_INFINITY }]),
      ),
    ).toBe(true);
  });
});
