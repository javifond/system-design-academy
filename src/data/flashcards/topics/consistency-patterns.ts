import type { Flashcard } from '../../schemas';

const lesson = 'consistency-and-caching';

export default [
  {
    id: 'l17-linearizable',
    lesson,
    front: 'Linearizability, informally?',
    back: 'Every operation appears to take effect at one instant between its start and end, so all clients see one order, and a completed write is visible to every later read.',
    kind: 'concept',
  },
  {
    id: 'l17-session-four',
    lesson,
    front: 'Terry’s four session guarantees?',
    back: 'Read your writes; monotonic reads (never go back in time); writes follow reads (a write is propagated after the reads it depends on); monotonic writes (your writes are applied in order).',
    kind: 'concept',
  },
  {
    id: 'l17-eventual',
    lesson,
    front: 'What does eventual consistency promise, and not promise?',
    back: 'If writes stop, all replicas eventually return the last value. It promises neither freshness nor order: a reader can even see an older value after a newer one.',
    kind: 'concept',
  },
  {
    id: 'l17-causal',
    lesson,
    front: 'Causal vs eventual consistency?',
    back: 'Causal keeps cause before effect everywhere: a reply never shows before its message. Eventual only promises convergence, so effects can appear before causes for a while.',
    kind: 'trade-off',
  },
  {
    id: 'l17-quorum',
    lesson,
    front: 'N, R, W: when do reads overlap writes, and what does it cost?',
    back: 'When R + W > N, every read set shares a replica with every write set. Latency is set by the slowest of the R or W replicas you wait for, so both are usually below N. Dynamo’s common choice: 3, 2, 2.',
    kind: 'number',
  },
  {
    id: 'l17-sloppy',
    lesson,
    front: 'Why is R + W > N not a guarantee in a Dynamo-style store?',
    back: 'Sloppy quorums let stand-in nodes take reads and writes when replicas are down, so quorums can miss each other; and concurrent writes still conflict, since quorums do not order them.',
    kind: 'concept',
  },
  {
    id: 'l17-hinted-handoff',
    lesson,
    front: 'Hinted handoff?',
    back: 'A stand-in node stores a write with a hint naming the intended replica and delivers it when that replica recovers. Writes stay available; the intended replica is stale until then.',
    kind: 'concept',
  },
  {
    id: 'l17-lww',
    lesson,
    front: 'Last writer wins: benefit and cost?',
    back: 'Replicas converge simply, by keeping the latest timestamp. The losing concurrent write disappears without an error. DynamoDB global tables (default mode) and concurrent S3 writes to one key work this way.',
    kind: 'trade-off',
  },
  {
    id: 'l17-cart',
    lesson,
    front: 'What happens when Dynamo’s cart merges conflicting versions?',
    back: 'Adds are never lost, but deleted items can resurface: a removal on one version loses to an add on another.',
    kind: 'trade-off',
  },
  {
    id: 'l17-crdt',
    lesson,
    front: 'What is a CRDT?',
    back: 'A conflict-free replicated data type: replicas accept updates without coordination and are guaranteed to converge once they have received the same updates.',
    kind: 'concept',
  },
  {
    id: 'l17-dynamodb',
    lesson,
    front: 'DynamoDB read consistency in brief?',
    back: 'Eventually consistent by default; strongly consistent reads cost twice as much and are not available on global secondary indexes or streams. Global tables: multi-Region eventual (last writer wins) by default, or multi-Region strong across exactly three Regions.',
    kind: 'number',
  },
  {
    id: 'l17-s3',
    lesson,
    front: 'S3’s consistency since December 2020?',
    back: 'Strong read-after-write for object writes and deletes in all Regions. Still: concurrent writes to one key are settled by the latest timestamp, no atomic multi-key updates, bucket configuration is eventually consistent.',
    kind: 'number',
  },
] satisfies Flashcard[];
