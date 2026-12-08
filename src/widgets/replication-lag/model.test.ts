import { describe, expect, test } from 'vitest';
import {
  COMMIT_MS,
  LIMITS,
  PRESETS,
  clampInput,
  simulate,
  type FollowerId,
  type NodeId,
  type ReplicationInput,
} from './model';

const base: ReplicationInput = {
  lagMs: [200, 200],
  ack: 'async',
  readAtMs: 100,
  readFrom: 'follower-1',
  readYourWrites: false,
  leaderCrashAtMs: null,
};
const run = (patch: Partial<ReplicationInput>) => simulate({ ...base, ...patch });

describe('worked examples', () => {
  test('a follower 200 ms behind serves the old value 100 ms after the write starts', () => {
    expect(run({ readAtMs: 100 }).read).toEqual({ servedBy: 'follower-1', sees: 'old' });
  });

  test('the same follower serves the new value once commit time plus its lag has passed', () => {
    expect(run({ readAtMs: COMMIT_MS + 200 }).read).toEqual({
      servedBy: 'follower-1',
      sees: 'new',
    });
  });

  test('each follower applies at commit time plus its own lag', () => {
    const result = run({ lagMs: [150, 900] });
    expect(result.commitMs).toBe(COMMIT_MS);
    expect(result.appliedMs).toEqual([COMMIT_MS + 150, COMMIT_MS + 900]);
  });

  test('async acknowledges at commit; sync waits for follower 1 to apply', () => {
    expect(run({ ack: 'async', lagMs: [700, 100] }).ackMs).toBe(COMMIT_MS);
    const sync = run({ ack: 'sync', lagMs: [700, 100] });
    expect(sync.ackMs).toBe(sync.appliedMs[0]);
    expect(sync.ackMs).toBe(COMMIT_MS + 700);
  });

  test('the leader sees its own write from commit time', () => {
    expect(run({ readFrom: 'leader', readAtMs: COMMIT_MS - 1 }).read.sees).toBe('old');
    expect(run({ readFrom: 'leader', readAtMs: COMMIT_MS }).read.sees).toBe('new');
  });

  test('read-your-writes sends the read to the leader while the chosen follower is behind', () => {
    const behind = run({
      readFrom: 'follower-2',
      lagMs: [100, 3000],
      readAtMs: 1000,
      readYourWrites: true,
    });
    expect(behind.read).toEqual({ servedBy: 'leader', sees: 'new' });
    const caughtUp = run({
      readFrom: 'follower-2',
      lagMs: [100, 3000],
      readAtMs: 4000,
      readYourWrites: true,
    });
    expect(caughtUp.read).toEqual({ servedBy: 'follower-2', sees: 'new' });
  });

  test('without a crash there is no failover and the write counts as acknowledged', () => {
    const result = run({});
    expect(result.failover).toBeNull();
    expect(result.acknowledged).toBe(true);
  });
});

describe('failover', () => {
  test('the most advanced follower (smallest lag) is promoted, follower 1 on a tie', () => {
    expect(run({ lagMs: [900, 300], leaderCrashAtMs: 2000 }).failover?.promoted).toBe('follower-2');
    expect(run({ lagMs: [300, 900], leaderCrashAtMs: 2000 }).failover?.promoted).toBe('follower-1');
    expect(run({ lagMs: [500, 500], leaderCrashAtMs: 2000 }).failover?.promoted).toBe('follower-1');
  });

  test('async: a crash after the acknowledgement and before any follower applies loses an acknowledged write', () => {
    const result = run({ ack: 'async', lagMs: [800, 1500], leaderCrashAtMs: 500 });
    expect(result.acknowledged).toBe(true);
    expect(result.failover).toEqual({ promoted: 'follower-1', lostAcknowledgedWrite: true });
  });

  test('async: a crash just before the acknowledgement loses no acknowledged write', () => {
    const result = run({ ack: 'async', lagMs: [800, 1500], leaderCrashAtMs: COMMIT_MS - 1 });
    expect(result.acknowledged).toBe(false);
    expect(result.failover?.lostAcknowledgedWrite).toBe(false);
  });

  test('sync: a crash just before follower 1 applies means the client never got an acknowledgement', () => {
    const result = run({ ack: 'sync', lagMs: [800, 1500], leaderCrashAtMs: COMMIT_MS + 799 });
    expect(result.acknowledged).toBe(false);
    expect(result.failover?.lostAcknowledgedWrite).toBe(false);
  });

  test('sync: a crash just after the acknowledgement keeps the write on the promoted follower', () => {
    const result = run({ ack: 'sync', lagMs: [800, 1500], leaderCrashAtMs: COMMIT_MS + 800 });
    expect(result.acknowledged).toBe(true);
    expect(result.failover).toEqual({ promoted: 'follower-1', lostAcknowledgedWrite: false });
  });

  test('after the crash, reads meant for the leader go to the promoted follower', () => {
    const lost = run({
      lagMs: [800, 1500],
      leaderCrashAtMs: 500,
      readFrom: 'leader',
      readAtMs: 3000,
    });
    expect(lost.read).toEqual({ servedBy: 'follower-1', sees: 'old' });
    const kept = run({
      lagMs: [100, 1500],
      leaderCrashAtMs: 500,
      readFrom: 'leader',
      readAtMs: 3000,
    });
    expect(kept.read).toEqual({ servedBy: 'follower-1', sees: 'new' });
  });

  test('a follower that had not applied the write by the crash never gets it', () => {
    const result = run({
      lagMs: [100, 1500],
      leaderCrashAtMs: 500,
      readFrom: 'follower-2',
      readAtMs: 6000,
    });
    expect(result.read).toEqual({ servedBy: 'follower-2', sees: 'old' });
  });
});

// Review Focus 2: invariants over a grid of inputs.
const LAGS = [0, 1, 199, 200, 1000, 2500, 4999, 5000];
const TIMES = [0, 1, COMMIT_MS - 1, COMMIT_MS, COMMIT_MS + 1, 250, 1000, 2550, 5050, 6000];
const CRASHES: (number | null)[] = [
  null,
  0,
  COMMIT_MS - 1,
  COMMIT_MS,
  COMMIT_MS + 1,
  250,
  1050,
  5050,
  6000,
];
const NODES: NodeId[] = ['leader', 'follower-1', 'follower-2'];

function* grid(): Generator<ReplicationInput> {
  for (const lag1 of LAGS)
    for (const lag2 of LAGS)
      for (const ack of ['async', 'sync'] as const)
        for (const readAtMs of TIMES)
          for (const readFrom of NODES)
            for (const readYourWrites of [false, true])
              for (const leaderCrashAtMs of CRASHES)
                yield {
                  lagMs: [lag1, lag2],
                  ack,
                  readAtMs,
                  readFrom,
                  readYourWrites,
                  leaderCrashAtMs,
                };
}

describe('invariants over a grid of inputs', () => {
  test('a read exactly at a follower’s apply time sees the write (no crash)', () => {
    for (const lag1 of LAGS)
      for (const lag2 of LAGS)
        for (const follower of ['follower-1', 'follower-2'] as FollowerId[]) {
          const input: ReplicationInput = { ...base, lagMs: [lag1, lag2], readFrom: follower };
          const at = simulate(input).appliedMs[follower === 'follower-1' ? 0 : 1];
          expect(simulate({ ...input, readAtMs: at }).read.sees).toBe('new');
        }
  });

  test('with zero lag, no read after the commit is stale', () => {
    for (const input of grid()) {
      if (input.lagMs[0] !== 0 || input.lagMs[1] !== 0) continue;
      if (input.readAtMs < COMMIT_MS) continue;
      if (input.leaderCrashAtMs !== null && input.leaderCrashAtMs < COMMIT_MS) continue;
      expect(simulate(input).read.sees, JSON.stringify(input)).toBe('new');
    }
  });

  test('sync mode never loses an acknowledged write', () => {
    for (const input of grid()) {
      if (input.ack !== 'sync') continue;
      expect(simulate(input).failover?.lostAcknowledgedWrite ?? false, JSON.stringify(input)).toBe(
        false,
      );
    }
  });

  test('async loses an acknowledged write exactly when the leader crashes after the ack and before the promoted follower applies', () => {
    for (const input of grid()) {
      if (input.ack !== 'async' || input.leaderCrashAtMs === null) continue;
      const result = simulate(input);
      // Worked out from the input alone, not from the result: the follower with less lag is
      // promoted (follower 1 on a tie); async acknowledges at commit.
      const promotedIndex = input.lagMs[1] < input.lagMs[0] ? 1 : 0;
      const promotedAppliedMs = COMMIT_MS + input.lagMs[promotedIndex];
      const expected =
        COMMIT_MS <= input.leaderCrashAtMs && promotedAppliedMs > input.leaderCrashAtMs;
      expect(result.failover?.promoted, JSON.stringify(input)).toBe(
        promotedIndex === 1 ? 'follower-2' : 'follower-1',
      );
      expect(result.failover?.lostAcknowledgedWrite, JSON.stringify(input)).toBe(expected);
    }
  });

  test('a lost acknowledged write is always an acknowledged one, and only happens with a crash', () => {
    for (const input of grid()) {
      const result = simulate(input);
      if (input.leaderCrashAtMs === null) expect(result.failover).toBeNull();
      if (result.failover?.lostAcknowledgedWrite) expect(result.acknowledged).toBe(true);
    }
  });

  test('read-your-writes never shows a stale value while the leader is up and has committed', () => {
    for (const input of grid()) {
      if (!input.readYourWrites || input.readAtMs < COMMIT_MS) continue;
      if (input.leaderCrashAtMs !== null && input.leaderCrashAtMs <= input.readAtMs) continue;
      expect(simulate(input).read.sees, JSON.stringify(input)).toBe('new');
    }
  });

  test('every result is finite and in range', () => {
    for (const input of grid()) {
      const result = simulate(input);
      for (const value of [result.commitMs, result.ackMs, ...result.appliedMs]) {
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('clampInput', () => {
  test('keeps lags, read time and crash time inside the slider ranges', () => {
    const clamped = clampInput({
      ...base,
      lagMs: [-50, 99_999],
      readAtMs: 10_000,
      leaderCrashAtMs: -1,
    });
    expect(clamped.lagMs).toEqual([LIMITS.lagMs.min, LIMITS.lagMs.max]);
    expect(clamped.readAtMs).toBe(LIMITS.readAtMs.max);
    expect(clamped.leaderCrashAtMs).toBe(LIMITS.crashAtMs.min);
  });

  test('replaces numbers that are not finite with defaults, and a non-finite crash with no crash', () => {
    const clamped = clampInput({
      ...base,
      lagMs: [Number.NaN, Number.POSITIVE_INFINITY],
      readAtMs: Number.NaN,
      leaderCrashAtMs: Number.NaN,
    });
    expect(clamped.lagMs).toEqual([LIMITS.lagMs.default, LIMITS.lagMs.default]);
    expect(clamped.readAtMs).toBe(LIMITS.readAtMs.default);
    expect(clamped.leaderCrashAtMs).toBeNull();
  });

  test('simulate clamps its input', () => {
    expect(simulate({ ...base, lagMs: [-10, 9e9] }).appliedMs).toEqual([
      COMMIT_MS,
      COMMIT_MS + LIMITS.lagMs.max,
    ]);
  });
});

describe('presets', () => {
  test('healthy, lagging follower and failover show what their names promise', () => {
    const byId = Object.fromEntries(PRESETS.map((p) => [p.id, simulate(p.input)]));
    expect(byId['healthy']?.read.sees).toBe('new');
    expect(byId['healthy']?.failover).toBeNull();
    expect(byId['lagging-follower']?.read.sees).toBe('old');
    expect(byId['failover']?.failover?.lostAcknowledgedWrite).toBe(true);
  });

  test('every preset is already inside the slider ranges', () => {
    for (const preset of PRESETS) expect(clampInput(preset.input)).toEqual(preset.input);
  });
});

describe('read verdict', () => {
  test('an old value is stale when the write was acknowledged before the read', () => {
    expect(run({ readAtMs: 100 }).readVerdict).toBe('stale');
  });

  test('an old value read before the acknowledgement is not stale', () => {
    expect(run({ readAtMs: 20 }).readVerdict).toBe('not-acknowledged');
    expect(run({ ack: 'sync', lagMs: [700, 100], readAtMs: 300 }).readVerdict).toBe(
      'not-acknowledged',
    );
  });

  test('in the failover preset with sync, the write never completes, so the old value is not stale', () => {
    const failover = PRESETS.find((preset) => preset.id === 'failover');
    if (!failover) throw new Error('failover preset missing');
    const result = simulate({ ...failover.input, ack: 'sync' });
    expect(result.acknowledged).toBe(false);
    expect(result.read.sees).toBe('old');
    expect(result.readVerdict).toBe('not-acknowledged');
  });

  test('stale means: acknowledged at or before the read, and the serving node lacks the write', () => {
    for (const ack of ['async', 'sync'] as const)
      for (const readAtMs of [0, 30, 50, 120, 400, 1000, 3000])
        for (const leaderCrashAtMs of [null, 40, 100, 600])
          for (const readFrom of ['leader', 'follower-1', 'follower-2'] as const) {
            const result = run({ ack, readAtMs, leaderCrashAtMs, readFrom, lagMs: [300, 900] });
            const stale =
              result.read.sees === 'old' && result.acknowledged && result.ackMs <= readAtMs;
            const expected =
              result.read.sees === 'new' ? 'new' : stale ? 'stale' : 'not-acknowledged';
            expect(result.readVerdict).toBe(expected);
          }
  });
});
