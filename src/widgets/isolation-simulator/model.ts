// Lesson 11 widget model: scripted two-transaction traces for each engine × isolation level × anomaly.
// Table-driven, not a concurrency engine. Every cell comes from research-L11.md (claims 9 and 10).

export type Engine = 'locking' | 'snapshot';
export type Level = 'read-uncommitted' | 'read-committed' | 'repeatable-read' | 'serializable';
export type Scenario =
  'dirty-read' | 'non-repeatable-read' | 'phantom' | 'lost-update' | 'write-skew';
/**
 * anomaly: it happens. blocked: a transaction waits and the anomaly cannot happen.
 * aborted: one transaction is rolled back (serialization failure 40001, or a deadlock victim).
 * prevented: the anomaly cannot happen and nobody waits (a snapshot hides the other's changes).
 */
export type Outcome = 'anomaly' | 'blocked' | 'aborted' | 'prevented';
export type Basis = 'stated' | 'derived';
export type SourceId = 'berenson-1995' | 'pg-isolation' | 'ports-grittner-2012';

export interface SimStep {
  tx: 'T1' | 'T2';
  statement: string;
  result: string;
  state: 'runs' | 'waits' | 'resumes' | 'fails';
  /** The step where the anomaly becomes visible. */
  anomaly?: true;
}

export interface Cell {
  outcome: Outcome;
  basis: Basis;
  sourceId: SourceId;
}

export interface RunResult {
  steps: SimStep[];
  outcome: Outcome;
  explanation: string;
}

export const ENGINES: readonly Engine[] = ['locking', 'snapshot'];
export const LEVELS: readonly Level[] = [
  'read-uncommitted',
  'read-committed',
  'repeatable-read',
  'serializable',
];
export const SCENARIOS: readonly Scenario[] = [
  'dirty-read',
  'non-repeatable-read',
  'phantom',
  'lost-update',
  'write-skew',
];

const cell = (outcome: Outcome, basis: Basis, sourceId: SourceId): Cell => ({
  outcome,
  basis,
  sourceId,
});
const B95 = 'berenson-1995';
const PG = 'pg-isolation';
const PORTS = 'ports-grittner-2012';

// Snapshot read uncommitted is PostgreSQL's read committed: "PostgreSQL's Read Uncommitted mode behaves like Read Committed".
const SNAPSHOT_READ_COMMITTED: Record<Scenario, Cell> = {
  'dirty-read': cell('prevented', 'stated', PG),
  'non-repeatable-read': cell('anomaly', 'stated', PG),
  phantom: cell('anomaly', 'stated', PG),
  'lost-update': cell('anomaly', 'derived', PG),
  'write-skew': cell('anomaly', 'derived', PG),
};

export const OUTCOMES: Record<Engine, Record<Level, Record<Scenario, Cell>>> = {
  locking: {
    'read-uncommitted': {
      'dirty-read': cell('anomaly', 'stated', B95),
      'non-repeatable-read': cell('anomaly', 'stated', B95),
      phantom: cell('anomaly', 'stated', B95),
      'lost-update': cell('anomaly', 'stated', B95),
      'write-skew': cell('anomaly', 'stated', B95),
    },
    'read-committed': {
      'dirty-read': cell('blocked', 'stated', B95),
      'non-repeatable-read': cell('anomaly', 'stated', B95),
      phantom: cell('anomaly', 'stated', B95),
      'lost-update': cell('anomaly', 'stated', B95),
      'write-skew': cell('anomaly', 'stated', B95),
    },
    'repeatable-read': {
      'dirty-read': cell('blocked', 'stated', B95),
      'non-repeatable-read': cell('blocked', 'stated', B95),
      phantom: cell('anomaly', 'stated', B95),
      'lost-update': cell('aborted', 'derived', B95),
      'write-skew': cell('aborted', 'derived', B95),
    },
    serializable: {
      'dirty-read': cell('blocked', 'stated', B95),
      'non-repeatable-read': cell('blocked', 'stated', B95),
      phantom: cell('blocked', 'stated', B95),
      'lost-update': cell('aborted', 'derived', B95),
      'write-skew': cell('aborted', 'derived', B95),
    },
  },
  snapshot: {
    'read-uncommitted': SNAPSHOT_READ_COMMITTED,
    'read-committed': SNAPSHOT_READ_COMMITTED,
    'repeatable-read': {
      'dirty-read': cell('prevented', 'stated', PG),
      'non-repeatable-read': cell('prevented', 'stated', PG),
      phantom: cell('prevented', 'stated', PG),
      'lost-update': cell('aborted', 'stated', PG),
      'write-skew': cell('anomaly', 'derived', PORTS),
    },
    serializable: {
      'dirty-read': cell('prevented', 'stated', PG),
      'non-repeatable-read': cell('prevented', 'stated', PG),
      phantom: cell('prevented', 'stated', PG),
      'lost-update': cell('aborted', 'derived', PG),
      'write-skew': cell('aborted', 'stated', PG),
    },
  },
};

// ---- Statements ----

const SQL = {
  readBalance: 'SELECT balance FROM accounts WHERE id = 1',
  writeBalance: 'UPDATE accounts SET balance = 120 WHERE id = 1',
  countPending: "SELECT count(*) FROM orders WHERE status = 'pending'",
  insertPending: "INSERT INTO orders (status) VALUES ('pending')",
  readLikes: 'SELECT likes FROM posts WHERE id = 7',
  writeLikes: 'UPDATE posts SET likes = 11 WHERE id = 7',
  countOnCall: 'SELECT count(*) FROM doctors WHERE on_call',
  offCall: (name: string) => `UPDATE doctors SET on_call = false WHERE name = '${name}'`,
  commit: 'COMMIT',
  rollback: 'ROLLBACK',
} as const;

const step = (
  tx: SimStep['tx'],
  statement: string,
  result: string,
  state: SimStep['state'] = 'runs',
): SimStep => ({
  tx,
  statement,
  result,
  state,
});
const anomalyStep = (
  tx: SimStep['tx'],
  statement: string,
  result: string,
  state: SimStep['state'] = 'runs',
): SimStep => ({
  ...step(tx, statement, result, state),
  anomaly: true,
});

const SERIALIZATION_CONCURRENT_UPDATE =
  'Fails: “could not serialize access due to concurrent update”, error code 40001. T2 is rolled back.';
const SERIALIZATION_DEPENDENCIES =
  'Fails: “could not serialize access due to read/write dependencies among transactions”, error code 40001. T2 is rolled back.';
const DEADLOCK =
  'Deadlock: each waits for a lock the other holds. The database rolls T2 back as the victim.';

// ---- Traces, one per behaviour ----

function dirtyRead(outcome: Outcome): SimStep[] {
  if (outcome === 'anomaly') {
    return [
      step('T2', SQL.writeBalance, 'Writes 120. Not committed yet.'),
      anomalyStep('T1', SQL.readBalance, 'Sees 120, a value T2 has not committed.'),
      step('T2', SQL.rollback, 'Undoes 120. T1 has read a value that never existed.'),
      step('T1', SQL.commit, 'Commits, having acted on a balance of 120.'),
    ];
  }
  if (outcome === 'blocked') {
    return [
      step('T2', SQL.writeBalance, 'Writes 120 and holds a write lock on the row until it ends.'),
      step('T1', SQL.readBalance, 'Waits: its read lock conflicts with T2’s write lock.', 'waits'),
      step('T2', SQL.rollback, 'Undoes 120 and releases its lock.'),
      step('T1', SQL.readBalance, 'Gets the lock and sees 100.', 'resumes'),
      step('T1', SQL.commit, 'Commits. It never saw the uncommitted value.'),
    ];
  }
  return [
    step('T2', SQL.writeBalance, 'Writes 120 as a new row version. Not committed yet.'),
    step('T1', SQL.readBalance, 'Sees 100, the last committed version, without waiting.'),
    step('T2', SQL.rollback, 'Discards the new version.'),
    step('T1', SQL.commit, 'Commits. It never saw the uncommitted value.'),
  ];
}

function nonRepeatableRead(engine: Engine, level: Level, outcome: Outcome): SimStep[] {
  if (outcome === 'anomaly') {
    const firstRead =
      engine === 'snapshot'
        ? 'Sees 100. The snapshot is taken for this statement only.'
        : level === 'read-uncommitted'
          ? 'Sees 100. At this level a read takes no lock at all.'
          : 'Sees 100. Its read lock is released as soon as the read ends.';
    return [
      step('T1', SQL.readBalance, firstRead),
      step('T2', SQL.writeBalance, 'Writes 120. Nothing stops it.'),
      step('T2', SQL.commit, 'Commits 120.'),
      anomalyStep('T1', SQL.readBalance, 'Sees 120: the same query, a different answer.'),
      step('T1', SQL.commit, 'Commits, having seen two balances in one transaction.'),
    ];
  }
  if (outcome === 'blocked') {
    return [
      step('T1', SQL.readBalance, 'Sees 100 and keeps its read lock until it ends.'),
      step('T2', SQL.writeBalance, 'Waits: T1 still holds a read lock on the row.', 'waits'),
      step('T1', SQL.readBalance, 'Sees 100 again.'),
      step('T1', SQL.commit, 'Commits and releases its locks.'),
      step('T2', SQL.writeBalance, 'Gets the lock and writes 120.', 'resumes'),
      step('T2', SQL.commit, 'Commits 120.'),
    ];
  }
  return [
    step('T1', SQL.readBalance, 'Sees 100. Its snapshot is fixed at this first statement.'),
    step(
      'T2',
      SQL.writeBalance,
      'Writes 120 as a new row version, without waiting: readers don’t block writers.',
    ),
    step('T2', SQL.commit, 'Commits 120.'),
    step('T1', SQL.readBalance, 'Sees 100 again, from its snapshot.'),
    step('T1', SQL.commit, 'Commits. Both reads agreed.'),
  ];
}

function phantom(engine: Engine, level: Level, outcome: Outcome): SimStep[] {
  if (outcome === 'anomaly') {
    const firstCount =
      engine === 'locking' && level === 'repeatable-read'
        ? 'Counts 2. Keeps read locks on the 2 rows it found, but not on the condition.'
        : 'Counts 2.';
    return [
      step('T1', SQL.countPending, firstCount),
      step('T2', SQL.insertPending, 'Inserts a new pending order. Nothing stops it.'),
      step('T2', SQL.commit, 'Commits the new order.'),
      anomalyStep(
        'T1',
        SQL.countPending,
        'Counts 3: a row that matches the condition has appeared.',
      ),
      step('T1', SQL.commit, 'Commits, having seen two different sets of rows.'),
    ];
  }
  if (outcome === 'blocked') {
    return [
      step(
        'T1',
        SQL.countPending,
        'Counts 2 and keeps a lock on the condition itself until it ends.',
      ),
      step(
        'T2',
        SQL.insertPending,
        'Waits: the new row matches the condition T1 has locked.',
        'waits',
      ),
      step('T1', SQL.countPending, 'Counts 2 again.'),
      step('T1', SQL.commit, 'Commits and releases its locks.'),
      step('T2', SQL.insertPending, 'Gets the lock and inserts the new order.', 'resumes'),
      step('T2', SQL.commit, 'Commits the new order.'),
    ];
  }
  return [
    step('T1', SQL.countPending, 'Counts 2. Its snapshot is fixed at this first statement.'),
    step('T2', SQL.insertPending, 'Inserts a new pending order, without waiting.'),
    step('T2', SQL.commit, 'Commits the new order.'),
    step('T1', SQL.countPending, 'Counts 2 again: the new row is not in its snapshot.'),
    step('T1', SQL.commit, 'Commits. Both counts agreed.'),
  ];
}

function lostUpdate(engine: Engine, outcome: Outcome): SimStep[] {
  if (outcome === 'aborted' && engine === 'locking') {
    return [
      step('T1', SQL.readLikes, 'Reads 10 and keeps a read lock until it ends.'),
      step('T2', SQL.readLikes, 'Reads 10 and keeps a read lock until it ends.'),
      step('T1', SQL.writeLikes, 'Waits: T2 holds a read lock on the row.', 'waits'),
      step('T2', SQL.writeLikes, DEADLOCK, 'fails'),
      step('T1', SQL.writeLikes, 'Gets the lock and writes 11.', 'resumes'),
      step('T1', SQL.commit, 'Commits 11. The app retries T2, which reads 11 and writes 12.'),
    ];
  }
  const opening = [
    step('T1', SQL.readLikes, 'Reads 10. The app will write 10 + 1.'),
    step('T2', SQL.readLikes, 'Reads 10. The app will also write 10 + 1.'),
    step('T1', SQL.writeLikes, 'Writes 11 and locks the row until it ends.'),
    step('T2', SQL.writeLikes, 'Waits for T1’s lock on the row.', 'waits'),
    step('T1', SQL.commit, 'Commits 11.'),
  ];
  if (outcome === 'aborted') {
    return [...opening, step('T2', SQL.writeLikes, SERIALIZATION_CONCURRENT_UPDATE, 'fails')];
  }
  const resumed =
    engine === 'snapshot'
      ? 'Gets the lock, finds the newer row and writes 11 over it.'
      : 'Gets the lock and writes 11 over T1’s 11.';
  return [
    ...opening,
    step('T2', SQL.writeLikes, resumed, 'resumes'),
    anomalyStep(
      'T2',
      SQL.commit,
      'Commits. Two likes, yet likes is 11, not 12: one update is lost.',
    ),
  ];
}

function writeSkew(engine: Engine, outcome: Outcome): SimStep[] {
  if (outcome === 'aborted' && engine === 'locking') {
    return [
      step('T1', SQL.countOnCall, 'Counts 2 and keeps read locks on both rows. Alice may leave.'),
      step('T2', SQL.countOnCall, 'Counts 2 and keeps read locks on both rows. Bob may leave.'),
      step('T1', SQL.offCall('Alice'), 'Waits: T2 holds a read lock on Alice’s row.', 'waits'),
      step('T2', SQL.offCall('Bob'), DEADLOCK, 'fails'),
      step('T1', SQL.offCall('Alice'), 'Gets the lock and takes Alice off call.', 'resumes'),
      step('T1', SQL.commit, 'Commits. Bob is still on call; T2’s retry counts 1 and stops.'),
    ];
  }
  const opening = [
    step('T1', SQL.countOnCall, 'Counts 2: Alice and Bob. Alice may leave.'),
    step('T2', SQL.countOnCall, 'Counts 2: Alice and Bob. Bob may leave.'),
    step('T1', SQL.offCall('Alice'), 'Takes Alice off call.'),
    step('T2', SQL.offCall('Bob'), 'Takes Bob off call. A different row, so no lock conflict.'),
    step('T1', SQL.commit, 'Commits.'),
  ];
  if (outcome === 'aborted') {
    return [...opening, step('T2', SQL.commit, SERIALIZATION_DEPENDENCIES, 'fails')];
  }
  return [
    ...opening,
    anomalyStep(
      'T2',
      SQL.commit,
      'Commits. Nobody is on call: each check was true, the result is not.',
    ),
  ];
}

function trace(engine: Engine, level: Level, scenario: Scenario, outcome: Outcome): SimStep[] {
  switch (scenario) {
    case 'dirty-read':
      return dirtyRead(outcome);
    case 'non-repeatable-read':
      return nonRepeatableRead(engine, level, outcome);
    case 'phantom':
      return phantom(engine, level, outcome);
    case 'lost-update':
      return lostUpdate(engine, outcome);
    case 'write-skew':
      return writeSkew(engine, outcome);
  }
}

// ---- Explanations ----

const LEVEL_NAME: Record<Level, string> = {
  'read-uncommitted': 'read uncommitted',
  'read-committed': 'read committed',
  'repeatable-read': 'repeatable read',
  serializable: 'serializable',
};

function explain(engine: Engine, level: Level, scenario: Scenario, outcome: Outcome): string {
  const at = LEVEL_NAME[level];
  if (engine === 'snapshot') {
    const asRc =
      level === 'read-uncommitted' ? ' PostgreSQL runs read uncommitted as read committed.' : '';
    switch (outcome) {
      case 'prevented':
        return scenario === 'dirty-read'
          ? `Every read sees only committed row versions, so an uncommitted write is invisible and nobody waits.${asRc}`
          : `At ${at}, every statement reads from one snapshot taken at the transaction’s first statement, so later commits by others are invisible.`;
      case 'anomaly':
        if (scenario === 'write-skew' && level === 'repeatable-read') {
          return 'Repeatable read is snapshot isolation: two transactions that write different rows never conflict, so both commit even though together they break the rule. PostgreSQL’s docs show this with sums; Ports and Grittner with these doctors.';
        }
        if (scenario === 'lost-update') {
          return `At ${at}, the second update waits for the first, then applies its own value to the newer row. The app computed 11 from a stale read, so one like disappears. Letting the database add one, likes = likes + 1, would be safe.${asRc}`;
        }
        if (scenario === 'write-skew') {
          return `At ${at}, nothing checks the rows a transaction read, only the rows it writes, and these write different rows.${asRc}`;
        }
        return `At ${at}, each statement takes a fresh snapshot, so it sees whatever was committed before it started.${asRc}`;
      case 'aborted':
        return scenario === 'lost-update'
          ? level === 'serializable'
            ? 'Serializable works like repeatable read plus extra checks, so the second updater is rolled back as at repeatable read; the docs describe this error only for repeatable read. Retry the whole transaction.'
            : 'A repeatable read transaction cannot change a row another transaction changed after its snapshot. It waits for the first updater, which commits, so it is rolled back. Retry the whole transaction.'
          : 'Serializable snapshot isolation notices that each transaction read what the other then changed, and rolls one back. PostgreSQL does not say which one, or whether at a statement or at commit. Retry it.';
      case 'blocked':
        return 'The snapshot engine does not block readers.';
    }
  }
  switch (outcome) {
    case 'anomaly':
      if (level === 'read-uncommitted') {
        return scenario === 'dirty-read'
          ? 'At read uncommitted, reads take no locks, so a reader can see a write that is later rolled back.'
          : 'At read uncommitted, reads take no locks; only writes lock, so nothing protects what a transaction has read.';
      }
      if (scenario === 'phantom') {
        return level === 'repeatable-read'
          ? 'Repeatable read keeps locks on the rows it read, but its lock on the search condition is short, so a new matching row can appear.'
          : 'Read committed releases each read lock as soon as the read ends, so new matching rows can appear.';
      }
      return 'Read committed releases each read lock as soon as the read ends, so another transaction can change what was just read.';
    case 'blocked':
      return scenario === 'dirty-read'
        ? 'A reader needs a read lock, which conflicts with the writer’s write lock, so it waits until the writer ends.'
        : scenario === 'phantom'
          ? 'Serializable keeps a lock on the search condition until commit, so an insert that matches it waits.'
          : 'Read locks are held until commit, so the writer waits until the reader ends.';
    case 'aborted':
      return 'Both hold long read locks on rows the other wants to write, so each waits for the other: a deadlock. The paper only says the anomaly is impossible here; the deadlock is derived from its lock rules. Retry the victim.';
    case 'prevented':
      return 'The locking engine prevents anomalies by waiting.';
  }
}

export function run(engine: Engine, level: Level, scenario: Scenario): RunResult {
  const { outcome } = OUTCOMES[engine][level][scenario];
  return {
    steps: trace(engine, level, scenario, outcome),
    outcome,
    explanation: explain(engine, level, scenario, outcome),
  };
}

// ---- Stepper state ----

export interface SimState {
  engine: Engine;
  level: Level;
  scenario: Scenario;
  /** How many steps are shown: 0 = none yet, steps.length = the whole run. */
  step: number;
}

export type SimAction =
  | { type: 'step' | 'back' | 'reset' }
  | { type: 'set'; engine?: Engine; level?: Level; scenario?: Scenario };

export const initialSimState: SimState = {
  engine: 'snapshot',
  level: 'read-committed',
  scenario: 'lost-update',
  step: 0,
};

const clamp = (value: number, max: number): number => Math.min(Math.max(value, 0), max);

export function simReducer(state: SimState, action: SimAction): SimState {
  const max = run(state.engine, state.level, state.scenario).steps.length;
  switch (action.type) {
    case 'step':
      return { ...state, step: clamp(clamp(state.step, max) + 1, max) };
    case 'back':
      return { ...state, step: clamp(clamp(state.step, max) - 1, max) };
    case 'reset':
      return { ...state, step: 0 };
    case 'set':
      return {
        engine: action.engine ?? state.engine,
        level: action.level ?? state.level,
        scenario: action.scenario ?? state.scenario,
        step: 0,
      };
  }
}
