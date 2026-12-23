import type { Flashcard } from '../../schemas';

const lesson = 'capacity-and-scaling';

export default [
  {
    id: 'l4-latency-throughput',
    lesson,
    front: 'Latency vs throughput: what does each measure, and what improves each?',
    back: 'Latency: how long one request takes; cut it with less distance, fewer round trips, less work and less queueing. Throughput: requests completed per second; raise it with parallelism and batching. More servers raise throughput, not the speed of one request.',
    kind: 'concept',
  },
  {
    id: 'l4-goodput',
    lesson,
    front: 'What is goodput, and when does it differ from throughput?',
    back: 'The part of throughput answered without errors and fast enough to be useful. Past saturation, throughput can stay high while goodput drops to zero, because clients have timed out before they get their answers.',
    kind: 'concept',
  },
  {
    id: 'l4-littles-law',
    lesson,
    front: 'State Little’s Law and one use for it.',
    back: 'Items in the system = arrival rate × average time in the system (L = λW). Example: 2,000 requests/s × 50 ms = 100 in flight, which sizes threads and pools. If latency rises tenfold, so does the concurrency you need.',
    kind: 'concept',
  },
  {
    id: 'l4-queueing',
    lesson,
    front: 'Why should you not run a server at 100% utilisation?',
    back: 'Many systems degrade before 100% utilisation: when capacity runs short, queues fill and every request waits longer. Set a utilisation target with headroom and alert on rising latency, an early sign of saturation.',
    kind: 'trade-off',
  },
  {
    id: 'l4-percentiles',
    lesson,
    front: 'Why use percentiles instead of the average for latency?',
    back: 'An average hides a slow tail: most requests can be fast while some are much slower. p50 shows the typical case, p99 and p99.9 a plausible worst case. Percentiles cannot be averaged across servers; merge histograms.',
    kind: 'concept',
  },
  {
    id: 'l4-fanout',
    lesson,
    front:
      'Each of 100 servers is slow 1 time in 100. What share of requests that fan out to all 100 are slow?',
    back: 'About 63%: 1 − 0.99¹⁰⁰. At 10 servers it is about 10%; at 50, about 40%.',
    kind: 'number',
  },
  {
    id: 'l4-hedged',
    lesson,
    front: 'What is a hedged request, and what does it cost?',
    back: 'Send a request to one replica; if no answer arrives within a short delay (for example the p95), send it to another and take the first answer. About 5% extra load for a much shorter tail. Only for requests that are safe to send twice.',
    kind: 'trade-off',
  },
  {
    id: 'l4-tied',
    lesson,
    front: 'How does a tied request differ from a hedged one?',
    back: 'It goes to two servers at once, each told about the other. Whichever starts executing first cancels the other, so there is little duplicate work.',
    kind: 'concept',
  },
  {
    id: 'l4-batching',
    lesson,
    front: 'What do Nagle’s algorithm and Kafka’s `linger.ms` have in common?',
    back: 'Both batch: they wait briefly to send more data together. Higher throughput and less overhead, at the cost of extra latency when traffic is light. Disable Nagle for interactive request-response traffic.',
    kind: 'trade-off',
  },
  {
    id: 'l4-bdp',
    lesson,
    front: 'What is the most one TCP connection can carry?',
    back: 'Window (bytes) × 8 ÷ round-trip time (s) bits per second. A 64 KiB window at 100 ms gives about 5.2 Mbit/s, whatever the link speed. On long paths, latency limits throughput.',
    kind: 'number',
  },
  {
    id: 'l4-dean-numbers',
    lesson,
    front:
      'Orders of magnitude: memory reference, data-centre round trip, disk seek, transatlantic round trip?',
    back: 'About 100 ns, 0.5 ms, 10 ms and 150 ms (Jeff Dean’s 2009 figures, orders of magnitude only). One local round trip costs thousands of memory references; an ocean crossing costs hundreds of local round trips.',
    kind: 'number',
  },
  {
    id: 'l4-coordinated-omission',
    lesson,
    front: 'What is coordinated omission, and how do you avoid it?',
    back: 'A load generator that waits for each response before sending the next stops sending while the server stalls, so the stall barely shows. Test at a fixed request rate and measure from when each request should have been sent.',
    kind: 'concept',
  },
  {
    id: 'l4-golden-signals',
    lesson,
    front: 'What are Google’s four golden signals?',
    back: 'Latency, traffic, errors and saturation. Throughput is not one of them; traffic measures demand.',
    kind: 'concept',
  },
] satisfies Flashcard[];
