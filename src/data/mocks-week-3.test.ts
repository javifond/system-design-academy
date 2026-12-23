import { describe, expect, test } from 'vitest';
import { MOCKS } from './mocks';

const seat = MOCKS.find((mock) => mock.id === 'seat-booking');

describe('Week 3 mock: seat reservations', () => {
  test('is a system design prompt, best after Week 2', () => {
    expect(seat?.kind).toBe('hld');
    expect(seat?.bestAfterWeek).toBe(2);
    expect(seat?.title).toBe('Seat reservations for a concert on-sale');
  });

  test('uses the default system design phases, 5 · 5 · 10 · 10 · 10 · 5 = 45 minutes', () => {
    expect(seat?.phases.map((p) => [p.name, p.minutes])).toEqual([
      ['Requirements', 5],
      ['Estimation', 5],
      ['API and data model', 10],
      ['High-level design', 10],
      ['Deep dive', 10],
      ['Wrap-up', 5],
    ]);
    expect(seat?.phases.reduce((sum, p) => sum + p.minutes, 0)).toBe(45);
  });

  test('states a hypothetical scale and the four requirements', () => {
    expect(seat?.scale).toMatch(/hypothetical/i);
    expect(seat?.prompt).toMatch(/specific seats/i);
    expect(seat?.prompt).toMatch(/10 minutes/);
    expect(seat?.prompt).toMatch(/twice|double/i);
    expect(seat?.prompt).toMatch(/pay/i);
  });

  test('rubric covers double booking with its isolation level, holds, the burst and idempotent payment', () => {
    const rubric = (seat?.rubric ?? []).map((r) => r.criterion).join('\n');
    expect(seat?.rubric.length).toBeGreaterThanOrEqual(4);
    expect(rubric).toMatch(/unique constraint|conditional write|row lock/i);
    expect(rubric).toMatch(/isolation level/i);
    expect(rubric).toMatch(/expir/i);
    expect(rubric).toMatch(/waiting room|queue/i);
    expect(rubric).toMatch(/cache/i);
    expect(rubric).toMatch(/idempotency key/i);
    expect(seat?.followUps.length).toBeGreaterThanOrEqual(3);
  });
});
