import { describe, expect, test } from 'vitest';
import { MOCKS } from './mocks';

describe('Week 4 mock', () => {
  test('the key-value store prompt is a system design interview for after Week 2, 45 minutes long', () => {
    const mock = MOCKS.find((m) => m.id === 'key-value-store');
    expect(mock?.kind).toBe('hld');
    expect(mock?.title).toBe('A distributed key-value store');
    expect(mock?.bestAfterWeek).toBe(2);
    expect(mock?.phases.reduce((sum, phase) => sum + phase.minutes, 0)).toBe(45);
  });

  test('it uses the default system design phases, 5 · 5 · 10 · 10 · 10 · 5 minutes', () => {
    const mock = MOCKS.find((m) => m.id === 'key-value-store');
    expect(mock?.phases.map((p) => [p.name, p.minutes])).toEqual([
      ['Requirements', 5],
      ['Estimation', 5],
      ['API and data model', 10],
      ['High-level design', 10],
      ['Deep dive', 10],
      ['Wrap-up', 5],
    ]);
  });

  test('its rubric covers partitioning, quorums, failures, conflicts and the consistency choice', () => {
    const rubric =
      MOCKS.find((m) => m.id === 'key-value-store')
        ?.rubric.map((r) => r.criterion)
        .join('\n') ?? '';
    for (const topic of [
      /virtual nodes/i,
      /quorum/i,
      /hinted handoff/i,
      /anti-entropy/i,
      /PACELC/,
    ]) {
      expect(rubric).toMatch(topic);
    }
    expect(MOCKS.find((m) => m.id === 'key-value-store')?.followUps.length).toBeGreaterThanOrEqual(
      3,
    );
  });
});
