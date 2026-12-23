import type { Flashcard } from '../schemas';
import replicationSyncAsync from './topics/replication-sync-async';
import shardingPartitioning from './topics/sharding-partitioning';
import consistentHashing from './topics/consistent-hashing';

export default [
  ...replicationSyncAsync,
  ...shardingPartitioning,
  ...consistentHashing,
] satisfies Flashcard[];
