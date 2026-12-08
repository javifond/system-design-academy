import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../../data/glossary';
import { ACRONYM_ALLOWLIST, buildTermIndex, findTerms } from '../../lib/acronyms';
import {
  BASIS,
  COPY,
  ENGINE_LABELS,
  LEVEL_LABELS,
  OUTCOME_LABELS,
  SCENARIO_LABELS,
  SOURCE_LABELS,
} from './copy';
import { ENGINES, LEVELS, SCENARIOS, run } from './model';

// T1 and T2 name the two transactions in the widget; they are labels, not acronyms to teach.
const allowlist = new Set([...ACRONYM_ALLOWLIST, 'T1', 'T2']);

describe('isolation simulator copy', () => {
  test('uses only acronyms that have glossary entries, in labels, results and explanations', () => {
    const runs = ENGINES.flatMap((e) => LEVELS.flatMap((l) => SCENARIOS.map((s) => run(e, l, s))));
    const text = [
      ...Object.values(COPY),
      ...Object.values(ENGINE_LABELS).flatMap((e) => [e.label, e.note]),
      ...Object.values(LEVEL_LABELS),
      ...Object.values(SCENARIO_LABELS).flatMap((s) => [s.label, s.description]),
      ...Object.values(OUTCOME_LABELS),
      ...Object.values(BASIS).flatMap((b) => Object.values(b)),
      ...Object.values(SOURCE_LABELS),
      // Statements are shown as code, so only results and explanations are prose.
      ...runs.flatMap((r) => [r.explanation, ...r.steps.map((s) => s.result)]),
    ].join('\n');
    const unknown = findTerms(text, buildTermIndex(GLOSSARY), allowlist)
      .filter((hit) => !hit.entry)
      .map((hit) => hit.token);
    expect(unknown).toEqual([]);
  });

  test('labels the two engines as the plan names them', () => {
    expect(ENGINE_LABELS.locking.label).toBe('Lock-based (textbook, Berenson et al. 1995)');
    expect(ENGINE_LABELS.snapshot.label).toBe('Snapshot-based (as PostgreSQL implements it)');
  });

  test('says where each verdict comes from: stated in the sources, or derived', () => {
    expect(BASIS.locking.stated).toMatch(/stated/i);
    expect(BASIS.locking.derived).toMatch(/derived from the locking rules/i);
    expect(BASIS.snapshot.derived).toMatch(/derived/i);
  });
});
