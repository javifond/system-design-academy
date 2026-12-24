import type { Flashcard } from '../schemas';

const lesson = 'network-and-egress';

export default [
  {
    id: 'p4-map',
    lesson,
    front: 'The transfer line of the bill is high. What do you draw first?',
    back: 'A map with one arrow for each flow, and on each arrow the terabytes a month and the price of a gigabyte. The bill names crossings. The map says who crosses, and why.',
    kind: 'concept',
  },
  {
    id: 'p4-zones',
    lesson,
    front: 'What does a gigabyte between two zones cost on Amazon, and how does the bill show it?',
    back: '$0.01 out and $0.01 in, so $0.02 (N. Virginia, December 2026). The bill counts both sides: 10 TB sent appear as 20 TB of DataTransfer-Regional-Bytes.',
    kind: 'number',
  },
  {
    id: 'p4-nat',
    lesson,
    front: 'What does a gigabyte through a NAT gateway cost?',
    back: '$0.045, on top of every other transfer fee, plus $0.045 an hour for each gateway (N. Virginia, December 2026). It is charged even when the destination is free.',
    kind: 'number',
  },
  {
    id: 'p4-endpoints',
    lesson,
    front: 'Gateway endpoint vs interface endpoint?',
    back: 'Gateway: S3 and DynamoDB only, a route table entry, free. Interface: most other services, $0.01 an hour in each zone and $0.01 a gigabyte. In three zones it beats NAT from about 620 GB a month.',
    kind: 'trade-off',
  },
  {
    id: 'p4-fields',
    lesson,
    front: 'Which comes first: a better compression level, or fewer fields?',
    back: 'Fewer fields. Look at what stays large after compression: random IDs do not compress, and repeated text nearly vanishes. In our test, removing unread fields cut the compressed size by 72%.',
    kind: 'concept',
  },
  {
    id: 'p4-level',
    lesson,
    front: 'When is the highest compression level right?',
    back: 'For files that are built once and sent many times. For answers built for each request it costs more than it saves: Brotli 11 took 113 ms where gzip 6 took 0.32 ms, for 23% fewer bytes.',
    kind: 'trade-off',
  },
  {
    id: 'p4-hit-ratio',
    lesson,
    front: 'When does a higher CDN hit ratio stop paying?',
    back: 'When the next step saves less than the older content costs you. Viewers receive the same bytes either way, so only the cost of a miss counts. With files in S3 that is almost nothing.',
    kind: 'trade-off',
  },
  {
    id: 'p4-same-zone',
    lesson,
    front: 'What does same-zone routing risk?',
    back: 'Uneven load. Load on a zone’s copies = share of the callers × number of zones: with half of the callers in one of three zones, 1.5 times the average. An autoscaler that watches the average misses it.',
    kind: 'trade-off',
  },
  {
    id: 'p4-switch',
    lesson,
    front: 'You add a gateway endpoint for S3 to a live network. What can break?',
    back: 'Open connections are cut at the switch. S3 also sees private addresses from then on, so policies with aws:SourceIp stop matching. Fix the policies first, then switch one zone at a time.',
    kind: 'concept',
  },
] satisfies Flashcard[];
