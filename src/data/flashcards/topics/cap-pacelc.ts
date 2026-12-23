import type { Flashcard } from '../../schemas';

const lesson = 'consistency-and-caching';

export default [
  {
    id: 'l18-cap-proved',
    lesson,
    front: 'What exactly did Gilbert and Lynch prove?',
    back: 'In an asynchronous network that may lose messages, no read/write object can guarantee both linearizable consistency and a response to every request at every non-failing node.',
    kind: 'concept',
  },
  {
    id: 'l18-definitions',
    lesson,
    front: 'CAP’s three definitions, per Gilbert and Lynch?',
    back: 'Consistency: linearizable. Availability: every request to a non-failing node gets a response, with no time bound. Partition: the network may lose arbitrarily many messages.',
    kind: 'concept',
  },
  {
    id: 'l18-p-not-optional',
    lesson,
    front: 'Why is “choose two of three” misleading?',
    back: 'Partitions are not optional across a network. The real choice is consistency or availability while a partition lasts, and it can differ per operation. Brewer (2012): the “2 of 3” formulation was always misleading.',
    kind: 'trade-off',
  },
  {
    id: 'l18-partition-mode',
    lesson,
    front: 'Brewer’s three steps for handling partitions?',
    back: 'Detect the partition; enter an explicit partition mode that limits some operations, chosen by the invariants at risk; then recover, restoring consistency and compensating for mistakes.',
    kind: 'concept',
  },
  {
    id: 'l18-atm',
    lesson,
    front: 'Brewer’s cash machine example of partition mode?',
    back: 'During a partition, the machine limits net withdrawals to a small amount, such as $200. Afterwards, if an account went negative, the bank charges a fee and expects repayment.',
    kind: 'trade-off',
  },
  {
    id: 'l18-pacelc',
    lesson,
    front: 'PACELC in one line?',
    back: 'If Partitioned: Availability or Consistency. Else: Latency or Consistency. The else half is paid on every request of a replicated system.',
    kind: 'concept',
  },
  {
    id: 'l18-abadi-classes',
    lesson,
    front: 'Abadi’s 2012 classifications (default settings)?',
    back: '`PA/EL`: Dynamo, Cassandra, Riak. `PC/EC`: VoltDB and H-Store, Megastore, BigTable and HBase. `PA/EC`: MongoDB, with caveats. Dated and adjustable: a vocabulary, not a scorecard.',
    kind: 'trade-off',
  },
  {
    id: 'l18-cp-ap',
    lesson,
    front: 'During a partition, what does a `CP` store do, and an `AP` store?',
    back: '`CP`: the minority side refuses or times out; nothing to reconcile later. `AP`: both sides accept writes; replicas diverge and must be reconciled by last writer wins, merging or the application.',
    kind: 'trade-off',
  },
  {
    id: 'l18-spanner',
    lesson,
    front: 'Is Spanner `CA`?',
    back: 'Brewer (2017): “no” technically, but “yes” in effect. It is technically `CP`, choosing consistency during partitions, with more than five 9s of availability because partitions are rare on Google’s network.',
    kind: 'concept',
  },
  {
    id: 'l18-cosmos-latency',
    lesson,
    front: 'What does strong consistency across regions cost in Azure Cosmos DB?',
    back: 'Write latency of twice the round trip between the two farthest regions, plus 10 ms at the 99th percentile; and accounts with several write regions cannot use it.',
    kind: 'number',
  },
  {
    id: 'l18-github',
    lesson,
    front: 'GitHub’s 2018 choice, in CAP terms?',
    back: 'After a 43-second partition and a cross-country failover left both sides with unique writes, GitHub chose consistency: 24 hours 11 minutes of degraded service rather than discarding writes.',
    kind: 'concept',
  },
  {
    id: 'l18-cloudflare',
    lesson,
    front: 'What did Cloudflare’s November 2020 incident show?',
    back: 'A partially failed switch made etcd nodes disagree; repeated Raft elections blocked writes for hours. A consistency-first core stays correct, so its dependants need a degraded mode.',
    kind: 'concept',
  },
] satisfies Flashcard[];
