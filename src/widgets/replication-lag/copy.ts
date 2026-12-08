// Visible text for the replication lag widget, kept out of the view so a test can check acronyms.
import type { NodeId } from './model';

export const NODE_LABELS: Record<NodeId, string> = {
  leader: 'Leader',
  'follower-1': 'Follower 1',
  'follower-2': 'Follower 2',
};

export const COPY = {
  title: 'One write, two followers, one read',
  intro:
    'A client writes to the leader, which commits and ships the change to two followers. Set each follower’s lag, choose when the leader acknowledges, then read from any node and see what it returns. Add a crash to see what failover keeps.',
  assumption:
    'A simplified model: the leader commits 50 ms after the write starts, each follower applies the change after its own lag, and nothing reaches a follower once the leader has crashed. “Sync” here waits for follower 1 to apply the change; real databases let you choose whether to wait for it to be received, written to disk or applied.',
  ackLegend: 'When the leader acknowledges',
  ackAsync: 'Async: as soon as it commits',
  ackSync: 'Sync: after follower 1 has the change',
  readLegend: 'Read from',
  readYourWrites: 'Read-your-writes: send my read to the leader while that follower is behind',
  crash: 'The leader crashes',
} as const;
