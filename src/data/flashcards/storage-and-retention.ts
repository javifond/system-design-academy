import type { Flashcard } from '../schemas';

const lesson = 'storage-and-retention';

export default [
  {
    id: 'p6-four-parts',
    lesson,
    front: 'What are the four parts of a storage bill?',
    back: 'Keeping (gigabytes × time), writing and listing (requests), reading back (requests, and gigabytes in cheap classes), and moving out. A cheaper class lowers the first and raises others.',
    kind: 'concept',
  },
  {
    id: 'p6-size-decides',
    lesson,
    front: 'Moving 1 TB to a cheaper class: why does the size of the objects decide?',
    back: 'The fee is for each object, and the saving for each gigabyte. S3 Standard to Glacier Instant Retrieval pays back in under 2 hours at 500 MB, and in 5.6 months at 200 KB.',
    kind: 'number',
  },
  {
    id: 'p6-minimums',
    lesson,
    front: 'Which two minimums does S3 Glacier Instant Retrieval have?',
    back: '90 days of storage, also if you delete sooner, and 128 KB for each object. A backup that lives for 14 days, or a file of 20 KB, costs more there than in Standard.',
    kind: 'number',
  },
  {
    id: 'p6-default-128',
    lesson,
    front: 'What does an S3 lifecycle rule do with objects below 128 KB?',
    back: 'It leaves them where they are, by default since September 2024. A size filter changes that. The default does not protect you from millions of files that are slightly larger.',
    kind: 'concept',
  },
  {
    id: 'p6-intelligent',
    lesson,
    front: 'Intelligent-Tiering or a plain lifecycle rule?',
    back: 'Intelligent-Tiering for large objects whose use you cannot predict: no retrieval fee, but a monthly fee for each object. A plain rule if you know that nobody reads them.',
    kind: 'trade-off',
  },
  {
    id: 'p6-hidden',
    lesson,
    front: 'Which storage do you pay for although no normal listing shows it?',
    back: 'Old versions (each a whole copy), unfinished multipart uploads, snapshots, disks without a machine, and the empty part of disks that are billed by their size.',
    kind: 'concept',
  },
  {
    id: 'p6-delete',
    lesson,
    front: 'How do you delete a large amount of data safely?',
    back: 'List it and let the owner agree to a number. Hide it, wait, then expire it with a rule. Know the last day on which you can go back: expired versions cannot be recovered.',
    kind: 'concept',
  },
  {
    id: 'p6-log-price',
    lesson,
    front: 'Logs: cut the days that you keep them, or what you take in?',
    back: 'Look at the prices. In CloudWatch, 1 TB costs $500 to take in and about $6 a month to store, so cut what arrives. In a store that you run yourself, the disks may matter more.',
    kind: 'trade-off',
  },
  {
    id: 'p6-predict',
    lesson,
    front: 'How do you price a new log line before it ships?',
    back: 'Calls a month × bytes ÷ 10⁹ × the price of a gigabyte. 250 million calls × 400 bytes at $0.50 are $50 a month. With 36 KB in the line, it is $4,500.',
    kind: 'number',
  },
] satisfies Flashcard[];
