import type { Quiz } from '../schemas';

export default {
  lesson: 'metrics-and-slos',
  q1: {
    prompt:
      'Your company promises its customers that 99% of all price requests take 300 ms or less, over 28 days. The `pricing` service runs in 12 copies. It has a classic histogram with boundaries at 0.1, 0.25, 0.5 and 1 second. Last week, 95.5% of the requests took 250 ms or less, and 99.7% took 500 ms or less. You need a number that says whether the promise is kept. What do you do?',
    options: [
      {
        id: 'A',
        text: 'Add a boundary at 0.3 seconds in all copies, then divide the summed count up to it by the summed count of all requests.',
        correct: true,
        why: 'The count at a boundary is exact, and counts from 12 copies can be added. So the result is the share that the promise talks about, with no estimate in it. The cost is one more series for each set of labels, a release, and no exact figure for the weeks before it. If the promise changes to 200 ms, you need another release.',
      },
      {
        id: 'B',
        text: 'Keep the boundaries, and let `histogram_fraction` work out the share of requests up to 0.3 seconds from the existing buckets.',
        correct: false,
        why: 'It needs no release, and it works for past weeks too. With narrow buckets it would be good enough. But here 0.3 lies inside a bucket from 0.25 to 0.5 that holds 4.2% of the requests. The true share can be anything from 95.5% to 99.7%, and a straight line through the bucket gives 96.3%. The target of 99% lies inside that range, so the estimate cannot decide it.',
      },
      {
        id: 'C',
        text: 'Let each copy calculate its own exact p99 with a summary, and check that the average of the 12 values is below 0.3 seconds.',
        correct: false,
        why: 'The p99 of each copy would be precise, more so than from buckets. The average destroys that. It does not know how many requests each copy had, so one slow copy disappears among eleven fast ones. The promise is about all requests, and percentiles cannot be combined into one for all.',
      },
      {
        id: 'D',
        text: 'Add the customer as a label to the existing histogram, so that the p99 can be checked for each customer who has the promise.',
        correct: false,
        why: 'The question behind it is good, because a total can hide one unhappy customer. But the boundaries stay wrong, so each of these p99 values is still a guess between 0.25 and 0.5. And the number of series is multiplied by the number of customers. Events with a customer field answer this question better.',
      },
    ],
  },
  q2: {
    prompt: `It is 14:20. At 14:00, version 2.9.0 of \`routing\` went to all copies. The release notes list three changes: new map data, a new version of the metrics library, and an extra query for closed roads. The dashboard of \`routing\` now shows this. It adds up the buckets of all copies before it estimates.

\`\`\`text
                       13:50       14:20
requests/s                75          75
errors                  0.1%        0.1%
p50                    35 ms    2,500 ms
p95                    90 ms    4,750 ms
p99                   140 ms    4,950 ms
processor                20%         20%
\`\`\`

The share of requests within 250 ms, which is the SLO, shows “no data” since 14:00. Nobody has complained yet.

Which signal do you open first, and why that one? Say what each possible result would mean, and what you would do next. What in the table is suspicious?`,
    modelAnswer: `**First: the same metric, without the estimate.** I look at the raw histogram of \`routing\`: the average, which is the sum divided by the count, and the count in each bucket.

\`\`\`promql
sum(rate(request_duration_seconds_sum{job="routing"}[5m]))
/
sum(rate(request_duration_seconds_count{job="routing"}[5m]))
\`\`\`

**Why.** There are two families of causes: \`routing\` is slow, or \`routing\` is measured differently. A percentile is an estimate from buckets, but the sum is exact. So one query, over all requests, separates the two. It takes less than a minute.

**What is suspicious.** The three values are 50%, 95% and 99% of exactly 5 seconds. That is what a straight line through **one** bucket from 0 to 5 gives. Real traffic does not look like that. Also, the median became 70 times slower with the same processor load. And the SLO shows no data, which means that the boundary at 250 ms is gone.

There is a check with simple arithmetic too. At 75 requests a second and 2.5 seconds each, about 190 requests would be in progress, instead of about 3. A gauge of the requests in progress would show it.

**What each result would mean.**

| Average and buckets | Meaning | Next step |
| --- | --- | --- |
| About 40 ms, and everything in one bucket up to 5 | The measurement changed, and users are fine | Repair the boundaries |
| About 2.5 s | It is real | Put the old version back now, then open a trace, with the extra query as the first suspect |
| About 40 ms in some copies, and seconds in others | Only part of the copies is affected | Compare them by version and by server |

I expect the first. The new metrics library probably uses its general default boundaries, 0, 5, 10, 25 and so on, which are meant for milliseconds. \`routing\` records seconds, so every normal request falls between 0 and 5.

**Why not a trace first?** A trace of one request would show about 40 ms, and that is a good second proof. But it is one request, and I would still not know about the others.

**Until I know, I treat it as real.** If the first query does not give a clear answer in a few minutes, I put the old version back. Meanwhile I look at the callers: \`booking\` waits for \`routing\`, so its own times would have grown as well.

**If it is the measurement, it still matters.** We are blind. The SLO has no data, so an alert on it cannot fire. I set the boundaries in the code, with one at 0.25, and release today. I add a test that reads the metrics page and fails if that boundary is missing, and an alert on “no data”. The percentiles since 14:00 cannot be repaired. The average for that time is still right.`,
    rubric: [
      {
        id: 'first-signal',
        criterion:
          'Opens the raw histogram first, the average or the bucket counts, because it separates a slow service from a changed measurement.',
        points: 2,
      },
      {
        id: 'pattern',
        criterion:
          'Notices a suspicious sign: the percentiles are fixed shares of 5 seconds, or the processor and the traffic did not change.',
        points: 2,
      },
      {
        id: 'results',
        criterion:
          'Says what a low average and a high average would each mean, and the next step for each.',
        points: 2,
      },
      {
        id: 'cause',
        criterion:
          'Explains that all requests fall into one wide bucket, for example because default boundaries for milliseconds meet values in seconds.',
        points: 2,
      },
      {
        id: 'real-until',
        criterion:
          'Treats it as real until it is checked, and is ready to put the old version back.',
        points: 1,
      },
      {
        id: 'blind',
        criterion:
          'Sees that the missing SLO data is a problem of its own, and prevents it with fixed boundaries, a test or an alert.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'The `notifications` service reads scan events from a queue and sends a message to the person who waits for the parcel. It uses three channels (email, SMS and push) through an outside provider, and runs in four copies. The company has 4,000 customers and the product manager says: “People should get the message soon after the scan.” Today there is one metric: a gauge with the duration of the last call to the provider. Design the metrics and one SLO. Name the types, the labels and the boundaries, estimate the number of series, and say what you will still not see.',
    modelAnswer: `**First I make “soon” a number.** I propose: 99% of valid messages are accepted by the provider within 120 seconds after the scan, over 28 days. The product manager has to agree on the 120. What people feel is the time since the scan, and not the time of our call to the provider. So the clock starts at the time in the scan event.

**The metrics.**

| Metric | Type | Labels | It answers |
| --- | --- | --- | --- |
| \`notification_delay_seconds\` | Histogram, 5, 15, 30, 60, 120, 300, 900, 3600 | channel | How long after the scan was the message accepted? |
| \`notification_messages_total\` | Counter | channel, outcome: accepted, failed, invalid address | How many, and how did they end? |
| \`provider_request_duration_seconds\` | Histogram, eight boundaries from 0.05 to 10 | channel, outcome: ok, error | Is it us or the provider? |
| \`notification_oldest_waiting_timestamp_seconds\` | Gauge | none | Is anything stuck? |

The boundary at 120 is there because of the SLO. The ones above it show how bad “late” is.

**The old gauge goes.** It shows only the last call before each scrape, and hides all the others.

**The SLO as a query.**

\`\`\`promql
  sum(rate(notification_delay_seconds_bucket{le="120.0"}[28d]))
/
  sum(rate(notification_messages_total{outcome!="invalid_address"}[28d]))
\`\`\`

A failed message counts as valid and not good. An address that does not exist is not valid, because we cannot do better. I still watch their number: a sudden rise would be our own bug.

**The number of series, for each copy.** The delay has 3 channels × (8 boundaries + 3) = 33. The counter has 3 × 3 = 9. The provider has 3 × 2 × 11 = 66. With the gauge that is 109, and 436 for four copies. That is cheap.

**What I leave out.** The customer as a label: 4,000 values would turn 436 into about 1.7 million at worst. The customer, the parcel number and the trace ID go into one event for each message.

**What I still cannot see.**

- **Messages that are stuck.** The histogram counts a message only when it is finished. If the queue stops, the SLO shows no late messages at all. That is why the gauge is there, with its own limit.
- **Whether the message arrived.** “Accepted” is the word of the provider. If it reports deliveries, I would add that next.
- **One customer without messages.** The total hides it. A daily query on the events finds it.`,
    rubric: [
      {
        id: 'user-time',
        criterion:
          'Measures from the scan to the message, not only the call to the provider, and gives “soon” a number.',
        points: 2,
      },
      {
        id: 'types',
        criterion:
          'Chooses a histogram for the delay and counters for the outcomes, and explains why the gauge for the last duration misleads.',
        points: 2,
      },
      {
        id: 'boundary',
        criterion: 'Puts a bucket boundary exactly at the limit of the SLO, and some above it.',
        points: 1,
      },
      {
        id: 'ratio',
        criterion:
          'Writes the SLO as good divided by valid, and says what counts as valid, with failed messages inside.',
        points: 2,
      },
      {
        id: 'cardinality',
        criterion:
          'Multiplies out the number of series, and keeps the customer in events instead of a label.',
        points: 2,
      },
      {
        id: 'hidden',
        criterion:
          'Names something that stays hidden, such as stuck messages, which need a gauge, or delivery to the phone.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
