import type { Quiz } from '../schemas';

export default {
  lesson: 'telemetry-pipelines',
  q1: {
    prompt:
      'A music service stores every trace, and its supplier charges for each gigabyte that is taken in. The bill for traces must fall by 90%. About 0.2% of the requests fail and another 1% are slow. When a customer writes about a failed payment, support opens the trace of that one request. The graph of the error rate is calculated from the stored traces. What do you change?',
    options: [
      {
        id: 'A',
        text: 'Let the first service keep 5% of all traces, chosen by trace ID, and multiply every number on the graphs by 20.',
        correct: false,
        why: 'This is the simplest to run. It saves 95%, also in the network, and it needs no memory in the pipeline. The corrected graphs would be right on average. But failures are kept at the same 5%, so support finds nothing for 19 of 20 customers who write.',
      },
      {
        id: 'B',
        text: 'Count all requests in the pipeline first, then keep every failed and slow trace and 5% of the others at the end.',
        correct: true,
        why: 'About 6% of the traces remain: 0.2% failed, 1% slow, and 5% of the rest. Support finds every request that was marked as failed, and the graph no longer depends on what is kept. The price is a Collector layer that holds all traces for some seconds, sends each trace to one place, and needs care at peak load.',
      },
      {
        id: 'C',
        text: 'Keep every failed and slow trace at the end of the pipeline, drop all the others, and leave the graphs as they are.',
        correct: false,
        why: 'It saves the most, almost 99%, and support finds its failures. But the graph is made from what is stored, so it would show about one failure in six requests. And nobody could compare a slow request with a normal one, because no normal one is left.',
      },
      {
        id: 'D',
        text: 'Go on taking in every trace, so that nothing is ever missing, and delete all of them after three days instead of 30.',
        correct: false,
        why: 'For three days every question can be answered, and the graphs stay right. If storage were the expensive part, this would be a good first step. This supplier charges for what comes in, and that does not change. A customer who writes after a week also finds nothing.',
      },
    ],
  },
  q2: {
    prompt: `A ticket shop starts selling a popular concert at 20:00. At 20:10 a colleague from finance writes: “We have far more payments than orders. Are we charging people twice?”

\`\`\`text
                                              19:50     20:10
orders a minute, graph                          900     1,400
payments a minute, page of the provider         870     2,050
failed orders, graph                           0.4%      0.3%
traces of an order with missing parts            1%       65%
memory in use, each of 3 gateways               52%       78%
\`\`\`

Both graphs come from metrics that the three gateway Collectors make from all spans, before they sample. A layer in front sends each trace to one gateway by its ID. In front of that, each machine has a Collector of its own. This is part of the gateways’ configuration:

\`\`\`yaml
processors:
  memory_limiter:
    check_interval: 1s
    limit_percentage: 80
    spike_limit_percentage: 20
\`\`\`

Which signal do you open first, and why? Say what each possible result would mean. What do you tell finance in the meantime?`,
    modelAnswer: `**First: the gateways’ own counters,** for spans accepted, refused and not put into the queue, for each of the three. They must reach me on a path that does not go through these gateways.

**Why.** There are two stories. Either customers are charged twice, or we no longer see all orders. The orders graph is made from spans, so it is only as complete as the pipeline. 65% broken traces say that spans are missing. The counters separate the two stories, and in the second they say where the spans are lost.

| What the counters show | What it means | Next |
| --- | --- | --- |
| \`otelcol_receiver_refused_spans\` rises | The memory limit is reached. The orders are real, and not counted | More gateways, or more memory |
| Nothing refused, but fewer spans arrive than the services produce | Loss before the gateways, in the queue of a service or of a machine’s Collector | The same counters there |
| \`otelcol_exporter_enqueue_failed_spans\` rises | The storage is too slow. That explains missing traces, but **not** the graph, which is made before that queue | Look for a second cause. Full queues also use memory |
| No loss anywhere | The graph is right, and there really are too many payments | Stop retries of payments. This is now an incident about money |

**What I expect.** The first row. The limiter begins to refuse at the soft limit, which is 80% minus 20%, so **60%**. The gateways are at 78%. Nobody reached “80%”, and it refuses all the same.

**A quick check without the pipeline.** I count the orders in the database for one minute. About 2,100 means that only the graph is wrong. About 1,400 means that finance is right.

**What I tell finance.** “We do not know yet. Our graph may be missing orders. I am counting them in the database and will write in five minutes.”

**What I do not trust.** The 0.3% failures. That number comes from the same incomplete spans, so the shop could be doing worse. And I do not start with a trace: two thirds are broken, and a missing span looks like a step that never happened.

**Afterwards.** The services count orders themselves, and not through spans. Refused spans raise an alert. Before the next big sale we test the pipeline with its load, not only the shop.`,
    rubric: [
      {
        id: 'own-counters',
        criterion:
          'Opens the Collectors’ own counters first, because the graph is only as complete as the pipeline.',
        points: 2,
      },
      {
        id: 'separates',
        criterion:
          'Says what different results would mean, including that no loss at all would make the double payments real.',
        points: 3,
      },
      {
        id: 'soft-limit',
        criterion:
          'Reads from the configuration that data is refused from 60%, so 78% is already above the limit.',
        points: 2,
      },
      {
        id: 'independent',
        criterion:
          'Checks with a count that does not pass through the pipeline, such as orders in the database.',
        points: 1,
      },
      {
        id: 'distrust',
        criterion: 'Does not trust the low error rate, because it comes from the same lost spans.',
        points: 1,
      },
      {
        id: 'finance',
        criterion: 'Tells finance what is known and what is not, without guessing.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A hotel booking site sends 1,000 GB of telemetry a day. It must be at most 400 GB by the end of the month. This is where it comes from:

| Source | GB a day |
| --- | --- |
| \`search\`: one event for each request, 2,000 a second. Of its 2.5 KB, 1.7 KB is the full list of hotels that were shown | 432 |
| Traces: every request, no sampling | 300 |
| \`rates\`: \`DEBUG\` lines, turned on during an incident in spring | 210 |
| Health checks, as events | 38 |
| \`payments\`: one event for each request | 12 |
| Audit log | 8 |

The text that people type into the search is in the event too, and sometimes it contains a name or a telephone number. The graphs are made from the stored events and traces. A colleague proposes: “Keep 40% of everything, then we are done.”

What do you keep, sample, clean or drop, and in which order? Say what each step hides, and how you will know that the pipeline itself is healthy.`,
    modelAnswer: `**I would not keep 40% of everything.** That throws away 60% of the failed payments and breaks the audit log, and still pays for \`DEBUG\` lines that nobody reads.

**Step 0: count first.** Requests, failures and times become metrics inside the services, before anything is removed. Otherwise every graph changes on the day of the first cut.

**Step 1: drop what nobody reads.**

- The \`DEBUG\` lines of \`rates\`: 210 GB. This hides details of its calculation. Whoever needs them turns them on for one hour, with an end time.
- The health checks: 38 GB. This hides one that fails now and then, so I keep a counter of failed ones.

**Step 2: remove a field, not events.** The list of hotels in \`search\` is 172.8 million × 1.7 KB, so about 294 GB. I replace it with the number of results and the version of the ranking. This hides which hotels somebody saw. If the ranking team needs that, it can store a small share for itself.

Now we are at **458 GB**, and no request has lost its event.

**Step 3: sample traces at the end.** Every failed and slow trace stays, about 1%, and 25% of the others. That is about 26% of 300 GB, so 77 GB. **Total: 235 GB.** This hides three of four normal requests, and also a wrong answer that was marked as a success. I store the rate with each trace.

I could sample harder, but I do not have to. The room that is left is for growth.

**What I do not touch.** \`payments\` is 1% of the volume and the most valuable part. The audit log is never sampled, and it gets a path of its own.

**Cleaning.** \`search\` stops writing the typed text. It records its length and the place that was recognised. In the Collector, a rule masks telephone numbers and mail addresses, as a safety net. A hash would not help: there are few enough telephone numbers to try them all.

**How I know that the pipeline is healthy.** I watch refused and dropped records, from a system outside it. A test booking that must fail runs every few minutes, and its trace has to be found in the storage. Each team sees its gigabytes every week, so that the next forgotten \`DEBUG\` is noticed in days and not in months.`,
    rubric: [
      {
        id: 'order',
        criterion:
          'Drops what nobody reads and removes the long field before sampling, instead of cutting everything equally.',
        points: 2,
      },
      {
        id: 'numbers',
        criterion: 'Shows with numbers that the plan stays below 400 GB.',
        points: 2,
      },
      {
        id: 'count-first',
        criterion: 'Makes the metrics before anything is removed or sampled.',
        points: 1,
      },
      {
        id: 'failures',
        criterion: 'Keeps every failed trace, and leaves the payments and the audit log complete.',
        points: 2,
      },
      {
        id: 'hides',
        criterion: 'Says for each step which question can no longer be answered.',
        points: 2,
      },
      {
        id: 'clean-and-watch',
        criterion:
          'Stops recording the typed text at the source, and watches the pipeline with a test that must arrive.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
