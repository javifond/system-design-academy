// Lesson 14 widget model: one write to a leader with two followers, a read, and an optional crash.
// A teaching model with illustrative numbers, not a simulation of any particular database.

export type FollowerId = 'follower-1' | 'follower-2';
export type NodeId = 'leader' | FollowerId;
export type AckMode = 'async' | 'sync';

export interface ReplicationInput {
  /** How long after the leader commits each follower applies the write, in ms. */
  lagMs: [number, number];
  /** `sync`: the leader waits for follower 1 before acknowledging. */
  ack: AckMode;
  /** When the read happens, in ms after the write starts. */
  readAtMs: number;
  readFrom: NodeId;
  /** Route the writer's own read to the leader while the chosen follower is behind. */
  readYourWrites: boolean;
  leaderCrashAtMs: number | null;
}

export interface ReplicationResult {
  commitMs: number;
  /** When the client would get its acknowledgement (if the leader is still up then). */
  ackMs: number;
  /** Whether the client actually got the acknowledgement before any crash. */
  acknowledged: boolean;
  appliedMs: [number, number];
  read: { servedBy: NodeId; sees: 'new' | 'old' };
  /**
   * `stale` only when the client had been told the write succeeded, at or before the read, and the
   * read still missed it. An old value read before that is the correct answer, not a stale one.
   */
  readVerdict: 'new' | 'stale' | 'not-acknowledged';
  failover: null | { promoted: FollowerId; lostAcknowledgedWrite: boolean };
}

/** Illustrative: the leader writes and commits locally this long after the write starts. */
export const COMMIT_MS = 50;

type Limit = { min: number; max: number; default: number };
export const LIMITS: { lagMs: Limit; readAtMs: Limit; crashAtMs: Limit } = {
  lagMs: { min: 0, max: 5000, default: 200 },
  readAtMs: { min: 0, max: 6000, default: 500 },
  crashAtMs: { min: 0, max: 6000, default: 500 },
};

export const FOLLOWERS: readonly FollowerId[] = ['follower-1', 'follower-2'];

const clamp = (value: number, { min, max }: Limit): number => Math.min(max, Math.max(min, value));
const clampOr = (value: number, limit: Limit): number =>
  Number.isFinite(value) ? clamp(value, limit) : limit.default;

/** Numbers into their slider ranges; a crash time that is not a finite number means no crash. */
export function clampInput(input: ReplicationInput): ReplicationInput {
  const crash = input.leaderCrashAtMs;
  return {
    ...input,
    lagMs: [clampOr(input.lagMs[0], LIMITS.lagMs), clampOr(input.lagMs[1], LIMITS.lagMs)],
    readAtMs: clampOr(input.readAtMs, LIMITS.readAtMs),
    leaderCrashAtMs:
      crash === null || !Number.isFinite(crash) ? null : clamp(crash, LIMITS.crashAtMs),
  };
}

const followerIndex = (id: FollowerId): 0 | 1 => (id === 'follower-1' ? 0 : 1);

export function simulate(raw: ReplicationInput): ReplicationResult {
  const input = clampInput(raw);
  const crash = input.leaderCrashAtMs;
  const commitMs = COMMIT_MS;
  const appliedMs: [number, number] = [commitMs + input.lagMs[0], commitMs + input.lagMs[1]];
  const ackMs = input.ack === 'sync' ? appliedMs[0] : commitMs;
  const acknowledged = crash === null || ackMs <= crash;

  // When each node holds the write. Nothing reaches a node after the leader has crashed.
  const holdsAt = (node: NodeId): number => {
    const at = node === 'leader' ? commitMs : appliedMs[followerIndex(node)];
    return crash !== null && at > crash ? Number.POSITIVE_INFINITY : at;
  };
  const sees = (node: NodeId): boolean => holdsAt(node) <= input.readAtMs;

  // The most advanced follower is the one with less lag; follower 1 wins a tie.
  const promoted: FollowerId = input.lagMs[1] < input.lagMs[0] ? 'follower-2' : 'follower-1';
  const failover =
    crash === null
      ? null
      : {
          promoted,
          lostAcknowledgedWrite: acknowledged && appliedMs[followerIndex(promoted)] > crash,
        };

  let servedBy: NodeId = input.readFrom;
  if (input.readYourWrites && servedBy !== 'leader' && !sees(servedBy)) servedBy = 'leader';
  if (servedBy === 'leader' && crash !== null && input.readAtMs >= crash) servedBy = promoted;

  const seesNew = sees(servedBy);
  let readVerdict: ReplicationResult['readVerdict'] = 'new';
  if (!seesNew)
    readVerdict = acknowledged && ackMs <= input.readAtMs ? 'stale' : 'not-acknowledged';

  return {
    commitMs,
    ackMs,
    acknowledged,
    appliedMs,
    read: { servedBy, sees: seesNew ? 'new' : 'old' },
    readVerdict,
    failover,
  };
}

export interface Preset {
  id: 'healthy' | 'lagging-follower' | 'failover';
  label: string;
  description: string;
  input: ReplicationInput;
}

export const PRESETS: readonly Preset[] = [
  {
    id: 'healthy',
    label: 'Healthy',
    description:
      'Both followers are a fraction of a second behind; a read half a second later sees the write anywhere.',
    input: {
      lagMs: [80, 120],
      ack: 'async',
      readAtMs: 500,
      readFrom: 'follower-1',
      readYourWrites: false,
      leaderCrashAtMs: null,
    },
  },
  {
    id: 'lagging-follower',
    label: 'Lagging follower',
    description:
      'Follower 2 is 2.5 seconds behind. The user saves, reloads after a second, and the read lands there.',
    input: {
      lagMs: [100, 2500],
      ack: 'async',
      readAtMs: 1000,
      readFrom: 'follower-2',
      readYourWrites: false,
      leaderCrashAtMs: null,
    },
  },
  {
    id: 'failover',
    label: 'Failover',
    description:
      'The leader acknowledges at once, then crashes before either follower has the write.',
    input: {
      lagMs: [800, 1500],
      ack: 'async',
      readAtMs: 2000,
      readFrom: 'leader',
      readYourWrites: false,
      leaderCrashAtMs: 500,
    },
  },
];
