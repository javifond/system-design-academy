import { describe, expect, test } from 'vitest';
import { addDays, daysBetween, formatDay, localDate } from './dates';

describe('calendar dates', () => {
  test('localDate uses the local calendar day, not UTC', () => {
    expect(localDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(localDate(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01');
  });

  test('addDays crosses month, year and daylight-saving boundaries by whole calendar days', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30'); // clocks change in Europe on 29 March 2026
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02'); // and in the US on 1 November 2026
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-05-10', -10)).toBe('2026-04-30');
  });

  test('daysBetween counts calendar days and is negative when the target is earlier', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-12-08', '2026-12-01')).toBe(-7);
    expect(daysBetween('2026-12-08', '2026-12-08')).toBe(0);
  });
});

describe('formatDay', () => {
  test('shows weekday, day and month for a calendar date, whatever the time zone', () => {
    expect(formatDay('2026-12-15')).toBe('Tue 15 Dec');
    expect(formatDay('2027-01-01')).toBe('Fri 1 Jan');
  });
});
