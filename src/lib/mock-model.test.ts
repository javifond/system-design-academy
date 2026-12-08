import { describe, expect, test } from 'vitest';
import {
  MOCK_MINUTES,
  activeAttempt,
  finishedAttempts,
  formatClock,
  mockClock,
  otherNotes,
  usedMs,
  type MockAttempt,
} from './mock-model';

describe('otherNotes', () => {
  const phases = [{ id: 'requirements' }, { id: 'design' }];

  test('lists non-empty notes saved under phase ids the interview no longer has, by id', () => {
    expect(
      otherNotes(phases, {
        requirements: 'kept',
        'zz-old': ' second ',
        'deep-dive': 'Saved before the phase was renamed',
        blank: '   ',
      }),
    ).toEqual([
      { phaseId: 'deep-dive', text: 'Saved before the phase was renamed' },
      { phaseId: 'zz-old', text: 'second' },
    ]);
  });

  test('is empty when every note belongs to a current phase', () => {
    expect(otherNotes(phases, { requirements: 'a', design: 'b' })).toEqual([]);
  });
});

const MIN = 60_000;
const PHASES = [5, 5, 10, 10, 10, 5].map((minutes) => ({ minutes }));
const START = '2026-12-08T10:00:00.000Z';
const at = (minutes: number, seconds = 0): number =>
  Date.parse(START) + minutes * MIN + seconds * 1000;

describe('mockClock', () => {
  test('the phases add up to the 45-minute interview', () => {
    expect(PHASES.reduce((sum, p) => sum + p.minutes, 0)).toBe(MOCK_MINUTES);
  });

  test('at the start: first phase, full time left', () => {
    expect(mockClock(PHASES, START, at(0))).toEqual({
      elapsedMs: 0,
      phaseIndex: 0,
      phaseRemainingMs: 5 * MIN,
      totalRemainingMs: 45 * MIN,
      overtimeMs: 0,
    });
  });

  test('one second before a boundary stays in the phase; the boundary moves on', () => {
    expect(mockClock(PHASES, START, at(4, 59)).phaseIndex).toBe(0);
    expect(mockClock(PHASES, START, at(4, 59)).phaseRemainingMs).toBe(1000);
    expect(mockClock(PHASES, START, at(5)).phaseIndex).toBe(1);
    expect(mockClock(PHASES, START, at(5)).phaseRemainingMs).toBe(5 * MIN);
  });

  test('the last second of the interview is still in the last phase, with no overtime', () => {
    const clock = mockClock(PHASES, START, at(44, 59));
    expect(clock.phaseIndex).toBe(5);
    expect(clock.totalRemainingMs).toBe(1000);
    expect(clock.overtimeMs).toBe(0);
  });

  test('past 45 minutes: last phase, nothing remaining, overtime counts up', () => {
    expect(mockClock(PHASES, START, at(45))).toMatchObject({
      phaseIndex: 5,
      phaseRemainingMs: 0,
      totalRemainingMs: 0,
      overtimeMs: 0,
    });
    expect(mockClock(PHASES, START, at(50)).overtimeMs).toBe(5 * MIN);
  });

  test('a start time in the future (clock changed) counts as just started', () => {
    expect(mockClock(PHASES, START, at(-3))).toMatchObject({
      elapsedMs: 0,
      phaseIndex: 0,
      overtimeMs: 0,
    });
  });

  test('an unparsable start time counts as just started, never NaN', () => {
    const clock = mockClock(PHASES, 'not a date', at(10));
    expect(clock).toMatchObject({ elapsedMs: 0, phaseIndex: 0, totalRemainingMs: 45 * MIN });
    expect(Object.values(clock).every(Number.isFinite)).toBe(true);
  });
});

describe('formatClock', () => {
  test('shows minutes and seconds, rounding partial seconds up', () => {
    expect(formatClock(45 * MIN)).toBe('45:00');
    expect(formatClock(61_000)).toBe('01:01');
    expect(formatClock(500)).toBe('00:01');
    expect(formatClock(0)).toBe('00:00');
  });

  test('minutes can exceed an hour; negative or non-finite input shows zero', () => {
    expect(formatClock(75 * MIN)).toBe('75:00');
    expect(formatClock(-5000)).toBe('00:00');
    expect(formatClock(Number.NaN)).toBe('00:00');
  });
});

describe('attempt selection', () => {
  const known = new Set(['hld-a', 'lld-b']);
  const attempt = (id: string, startedAt: string, endedAt?: string): MockAttempt => ({
    id,
    startedAt,
    notes: {},
    ...(endedAt ? { endedAt } : {}),
  });

  test('the active attempt is the latest unfinished one for a known prompt', () => {
    const attempts = [
      attempt('hld-a', '2026-12-01T10:00:00.000Z', '2026-12-01T10:45:00.000Z'),
      attempt('lld-b', '2026-12-02T10:00:00.000Z'),
    ];
    expect(activeAttempt(attempts, known)?.startedAt).toBe('2026-12-02T10:00:00.000Z');
  });

  test('an unfinished attempt for a prompt that no longer exists is not active', () => {
    expect(activeAttempt([attempt('gone', '2026-12-02T10:00:00.000Z')], known)).toBeUndefined();
  });

  test('finished attempts list known prompts only, newest first', () => {
    const attempts = [
      attempt('hld-a', '2026-12-01T10:00:00.000Z', '2026-12-01T10:40:00.000Z'),
      attempt('gone', '2026-12-02T10:00:00.000Z', '2026-12-02T10:40:00.000Z'),
      attempt('lld-b', '2026-12-03T10:00:00.000Z', '2026-12-03T10:30:00.000Z'),
      attempt('hld-a', '2026-12-04T10:00:00.000Z'),
    ];
    expect(finishedAttempts(attempts, known).map((a) => a.startedAt)).toEqual([
      '2026-12-03T10:00:00.000Z',
      '2026-12-01T10:00:00.000Z',
    ]);
  });

  test('time used is end minus start, never negative or NaN', () => {
    expect(usedMs(attempt('hld-a', START, '2026-12-08T10:38:30.000Z'))).toBe(38 * MIN + 30_000);
    expect(usedMs(attempt('hld-a', START, '2026-12-08T09:00:00.000Z'))).toBe(0);
    expect(usedMs(attempt('hld-a', 'bad', 'worse'))).toBe(0);
    expect(usedMs(attempt('hld-a', START))).toBe(0);
  });
});
