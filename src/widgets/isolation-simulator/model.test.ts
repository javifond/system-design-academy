import { describe, expect, test } from 'vitest';
import {
  ENGINES,
  LEVELS,
  OUTCOMES,
  SCENARIOS,
  initialSimState,
  run,
  simReducer,
  type Engine,
  type Level,
  type Outcome,
  type Scenario,
} from './model';

// Written from .superpowers/research/wave-1/research-L11.md, claims 9 and 10.
// A = anomaly, B = blocked, X = aborted, P = prevented (nobody waits). Lower case s/d = stated/derived.
// Columns: read uncommitted, read committed, repeatable read, serializable.
const EXPECTED: Record<Engine, Record<Scenario, [string, string, string, string]>> = {
  // Berenson et al. 1995, Table 4 for anomalies, Table 2 lock rules for blocking. Deadlocks are derived.
  locking: {
    'dirty-read': ['As', 'Bs', 'Bs', 'Bs'],
    'non-repeatable-read': ['As', 'As', 'Bs', 'Bs'],
    phantom: ['As', 'As', 'As', 'Bs'],
    'lost-update': ['As', 'As', 'Xd', 'Xd'],
    'write-skew': ['As', 'As', 'Xd', 'Xd'],
  },
  // PostgreSQL 19, 13.2: read uncommitted behaves as read committed. INFERRED cells are derived.
  snapshot: {
    'dirty-read': ['Ps', 'Ps', 'Ps', 'Ps'],
    'non-repeatable-read': ['As', 'As', 'Ps', 'Ps'],
    phantom: ['As', 'As', 'Ps', 'Ps'],
    'lost-update': ['Ad', 'Ad', 'Xs', 'Xd'],
    'write-skew': ['Ad', 'Ad', 'Ad', 'Xs'],
  },
};

const CODE: Record<string, Outcome> = { A: 'anomaly', B: 'blocked', X: 'aborted', P: 'prevented' };

const ALL: [Engine, Level, Scenario][] = ENGINES.flatMap((engine) =>
  LEVELS.flatMap((level) =>
    SCENARIOS.map((scenario): [Engine, Level, Scenario] => [engine, level, scenario]),
  ),
);

/** The value each anomaly leaves behind, as the step that shows it words it. */
const ANOMALOUS_VALUE: Record<Scenario, string> = {
  'dirty-read': 'Sees 120',
  'non-repeatable-read': 'Sees 120',
  phantom: 'Counts 3',
  'lost-update': 'likes is 11',
  'write-skew': 'Nobody is on call',
};

describe('OUTCOMES truth table', () => {
  test('has exactly 40 cells: 2 engines × 4 levels × 5 scenarios', () => {
    expect(ALL).toHaveLength(40);
    const cells = ENGINES.flatMap((e) =>
      LEVELS.flatMap((l) => SCENARIOS.map((s) => OUTCOMES[e][l][s])),
    );
    expect(cells.filter(Boolean)).toHaveLength(40);
  });

  test.each(ALL)('%s / %s / %s matches the research note', (engine, level, scenario) => {
    const code = EXPECTED[engine][scenario][LEVELS.indexOf(level)];
    const cell = OUTCOMES[engine][level][scenario];
    expect(cell.outcome).toBe(CODE[code?.[0] ?? '']);
    expect(cell.basis).toBe(code?.[1] === 'd' ? 'derived' : 'stated');
    expect(cell.sourceId).not.toBe('');
  });

  test('in the snapshot engine, read uncommitted behaves exactly as read committed', () => {
    for (const scenario of SCENARIOS) {
      expect(OUTCOMES.snapshot['read-uncommitted'][scenario].outcome).toBe(
        OUTCOMES.snapshot['read-committed'][scenario].outcome,
      );
      expect(run('snapshot', 'read-uncommitted', scenario).steps).toEqual(
        run('snapshot', 'read-committed', scenario).steps,
      );
    }
  });

  test('every deadlock cell is derived, because Berenson et al. never mention deadlock', () => {
    for (const [engine, level, scenario] of ALL) {
      const result = run(engine, level, scenario);
      if (result.steps.some((s) => /deadlock/i.test(s.result))) {
        expect(OUTCOMES[engine][level][scenario].basis).toBe('derived');
      }
    }
  });
});

describe('run: scripted traces', () => {
  test.each(ALL)('%s / %s / %s ends in its cell’s outcome', (engine, level, scenario) => {
    const result = run(engine, level, scenario);
    expect(result.outcome).toBe(OUTCOMES[engine][level][scenario].outcome);
    expect(result.steps.length).toBeGreaterThanOrEqual(4);
    expect(result.explanation.length).toBeGreaterThan(40);
  });

  test.each(ALL)(
    '%s / %s / %s shows the anomalous value only when the anomaly happens',
    (engine, level, scenario) => {
      const result = run(engine, level, scenario);
      const shown = result.steps.filter((s) => s.result.includes(ANOMALOUS_VALUE[scenario]));
      if (result.outcome === 'anomaly') {
        expect(shown.length).toBeGreaterThan(0);
        expect(result.steps.filter((s) => s.anomaly)).toEqual([shown[shown.length - 1]]);
      } else {
        expect(shown).toEqual([]);
        expect(result.steps.some((s) => s.anomaly)).toBe(false);
      }
    },
  );

  test.each(ALL)(
    '%s / %s / %s: an aborted run has one failing step naming 40001 or a deadlock',
    (engine, level, scenario) => {
      const result = run(engine, level, scenario);
      const fails = result.steps.filter((s) => s.state === 'fails');
      if (result.outcome !== 'aborted') {
        expect(fails).toEqual([]);
        return;
      }
      const failed = fails[0];
      expect(fails).toHaveLength(1);
      if (!failed) return;
      expect(failed.result).toMatch(/40001|deadlock/i);
      // Nothing more from the rolled-back transaction after it fails.
      const after = result.steps.slice(result.steps.indexOf(failed) + 1);
      expect(after.every((s) => s.tx !== failed.tx)).toBe(true);
      // A serialization failure is the last step; a deadlock victim lets the survivor finish.
      if (/40001/.test(failed.result)) expect(result.steps.at(-1)).toBe(failed);
      else expect(after.at(-1)?.statement).toBe('COMMIT');
    },
  );

  test.each(ALL)(
    '%s / %s / %s: a blocked run waits, then resumes, with no failure',
    (engine, level, scenario) => {
      const result = run(engine, level, scenario);
      const states = result.steps.map((s) => s.state);
      if (result.outcome === 'blocked') {
        expect(states).toContain('waits');
        expect(states).toContain('resumes');
        expect(states).not.toContain('fails');
      }
      if (result.outcome === 'prevented') expect(states.every((s) => s === 'runs')).toBe(true);
    },
  );

  test('a transaction never runs a statement while it is waiting', () => {
    for (const [engine, level, scenario] of ALL) {
      const waiting = new Set<string>();
      for (const step of run(engine, level, scenario).steps) {
        if (step.state === 'resumes') {
          expect(waiting.has(step.tx)).toBe(true);
          waiting.delete(step.tx);
        } else if (step.state === 'fails') {
          // A waiting statement may wake up only to fail (a serialization failure after the wait).
          waiting.delete(step.tx);
        } else {
          expect(waiting.has(step.tx)).toBe(false);
          if (step.state === 'waits') waiting.add(step.tx);
        }
      }
    }
  });

  test('only the locking engine at read uncommitted lets a reader see an uncommitted value', () => {
    for (const engine of ENGINES) {
      for (const level of LEVELS) {
        const sawUncommitted = run(engine, level, 'dirty-read').steps.some(
          (s) => s.tx === 'T1' && s.result.includes('120'),
        );
        expect(sawUncommitted).toBe(engine === 'locking' && level === 'read-uncommitted');
      }
    }
  });

  test('lost update: both read 10 and write 11, the application’s read + 1', () => {
    const steps = run('locking', 'read-committed', 'lost-update').steps;
    expect(steps.filter((s) => s.result.startsWith('Reads 10'))).toHaveLength(2);
    expect(steps.filter((s) => s.statement.includes('SET likes = 11'))).not.toHaveLength(0);
  });

  test('write skew: two on-call doctors each take themselves off', () => {
    const steps = run('snapshot', 'repeatable-read', 'write-skew').steps;
    expect(steps.some((s) => s.tx === 'T1' && s.statement.includes("'Alice'"))).toBe(true);
    expect(steps.some((s) => s.tx === 'T2' && s.statement.includes("'Bob'"))).toBe(true);
  });
});

describe('simReducer', () => {
  const start = initialSimState;
  const length = (s: typeof start): number => run(s.engine, s.level, s.scenario).steps.length;

  test('starts at step 0 on PostgreSQL’s default level with the anomaly it allows most often', () => {
    expect(start).toEqual({
      engine: 'snapshot',
      level: 'read-committed',
      scenario: 'lost-update',
      step: 0,
    });
  });

  test('step advances one at a time and stops at the last step', () => {
    let state = start;
    for (let i = 0; i < length(start) + 3; i += 1) state = simReducer(state, { type: 'step' });
    expect(state.step).toBe(length(start));
  });

  test('back goes back one step and never below 0', () => {
    expect(simReducer(start, { type: 'back' }).step).toBe(0);
    const two = simReducer(simReducer(start, { type: 'step' }), { type: 'step' });
    expect(simReducer(two, { type: 'back' }).step).toBe(1);
  });

  test('reset returns to step 0 and keeps the choices', () => {
    const moved = simReducer({ ...start, engine: 'locking', step: 3 }, { type: 'reset' });
    expect(moved).toEqual({ ...start, engine: 'locking', step: 0 });
  });

  test.each([
    { engine: 'locking' as const },
    { level: 'serializable' as const },
    { scenario: 'write-skew' as const },
  ])('changing %o mid-run resets to step 0', (change) => {
    const midRun = { ...start, step: 3 };
    const next = simReducer(midRun, { type: 'set', ...change });
    expect(next).toEqual({ ...start, ...change, step: 0 });
  });

  test('an out-of-range step is clamped into [0, steps.length]', () => {
    const over = simReducer({ ...start, step: 99 }, { type: 'step' });
    expect(over.step).toBe(length(start));
    const under = simReducer({ ...start, step: -4 }, { type: 'back' });
    expect(under.step).toBe(0);
  });
});
