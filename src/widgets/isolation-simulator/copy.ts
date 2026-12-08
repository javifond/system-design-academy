// Visible text for the isolation simulator, kept out of the view so a test can check acronyms.
import type { Engine, Level, Outcome, Scenario, SourceId } from './model';

export const ENGINE_LABELS: Record<Engine, { label: string; note: string }> = {
  locking: {
    label: 'Lock-based (textbook, Berenson et al. 1995)',
    note: 'Readers and writers take locks; a conflicting request waits until the lock is released.',
  },
  snapshot: {
    label: 'Snapshot-based (as PostgreSQL implements it)',
    note: 'Writers create new row versions; readers see a snapshot of committed versions and never wait.',
  },
};

export const LEVEL_LABELS: Record<Level, string> = {
  'read-uncommitted': 'Read uncommitted',
  'read-committed': 'Read committed',
  'repeatable-read': 'Repeatable read',
  serializable: 'Serializable',
};

export const SCENARIO_LABELS: Record<Scenario, { label: string; description: string }> = {
  'dirty-read': {
    label: 'Dirty read',
    description: 'T2 changes a balance from 100 to 120, then rolls back. Does T1 ever see 120?',
  },
  'non-repeatable-read': {
    label: 'Non-repeatable read',
    description: 'T1 reads a balance twice while T2 changes it from 100 to 120 and commits.',
  },
  phantom: {
    label: 'Phantom',
    description: 'T1 counts pending orders twice while T2 inserts a new one and commits.',
  },
  'lost-update': {
    label: 'Lost update',
    description:
      'Two likes arrive at once. Each transaction reads the count, 10, and the app writes 10 + 1.',
  },
  'write-skew': {
    label: 'Write skew',
    description:
      'Alice and Bob are on call. Each checks that someone else is, then takes themselves off.',
  },
};

export const OUTCOME_LABELS: Record<Outcome, string> = {
  anomaly: 'The anomaly happened',
  blocked: 'Prevented by waiting',
  aborted: 'Prevented by rolling one transaction back',
  prevented: 'Prevented without waiting',
};

export const BASIS: Record<Engine, Record<'stated' | 'derived', string>> = {
  locking: {
    stated: 'Stated in the paper',
    derived: 'Derived from the locking rules; the paper does not say it',
  },
  snapshot: {
    stated: 'Stated in the docs',
    derived: 'Derived from the documented rules; the docs do not say it outright',
  },
};

export const SOURCE_LABELS: Record<SourceId, string> = {
  'berenson-1995': 'Berenson et al. 1995, tables 2 and 4',
  'pg-isolation': 'PostgreSQL 19 documentation, section 13.2',
  'ports-grittner-2012': 'Ports and Grittner 2012, the on-call doctors example',
};

export const COPY = {
  title: 'Isolation levels, one anomaly at a time',
  intro:
    'Pick an engine, an isolation level and an anomaly, then step through two transactions, T1 and T2, one statement at a time.',
  assumption:
    'A simplified model: a fixed script per case, not a real database. Engines differ in detail; MySQL’s InnoDB, for one, mixes snapshots and locks at repeatable read.',
  engine: 'Engine',
  level: 'Isolation level',
  scenario: 'Anomaly',
  step: 'Step',
  back: 'Back',
  reset: 'Reset',
  ready: 'Ready. Press Step to run the first statement.',
  timeline: 'Statements in the order they run',
  outcome: 'Outcome',
  basis: 'Basis',
  source: 'Source',
} as const;
