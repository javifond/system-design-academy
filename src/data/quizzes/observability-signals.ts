import type { Quiz } from '../schemas';

export default {
  lesson: 'observability-signals',
  q1: {
    prompt:
      'A team runs 12 services and has 60 dashboards. After each incident it adds a graph for what went wrong. In the last quarter there were nine incidents. In seven of them, engineers had to add log lines and deploy them before they could see what was happening. No two incidents had the same cause. Which change helps most with the next one?',
    options: [
      {
        id: 'A',
        text: 'Build a dashboard and an alert for each of the nine causes, and review the whole set with every team once a quarter.',
        correct: false,
        why: 'This is good protection against the same nine failures. But no two incidents had the same cause, so the tenth will probably be new as well, and the sixty-ninth graph will be green too. The team already does this, and it is what led here.',
      },
      {
        id: 'B',
        text: 'Write one detailed event for each request in every service, with the version, the customer and the trace ID on it.',
        correct: true,
        why: 'The team lacks answers to questions that it could not predict. Events with many fields can be grouped in ways that nobody planned, and the shared trace ID and version connect the 12 services. The cost is storage that grows with traffic, and the work of agreeing on names. It helps only with fields that were recorded, so the list will grow after each incident.',
      },
      {
        id: 'C',
        text: 'Collect the existing metrics every 5 seconds instead of every 60, so that short problems become visible on the graphs.',
        correct: false,
        why: 'Finer steps do help with short peaks, and they cost twelve times the samples. But the engineers did not miss a peak. They saw that something was wrong and could not see why. A more detailed sum still does not say who or where.',
      },
      {
        id: 'D',
        text: 'Add a tool that learns the normal behaviour of all the metrics, and reports anything unusual without a fixed limit.',
        correct: false,
        why: 'It can notice a problem that no fixed limit covers, so it may shorten the time to detect. But it reads the same sums as the dashboards. It can say that a number is odd. It cannot say which customers share the problem, because that was never recorded.',
      },
    ],
  },
  q2: {
    prompt: `It is 18:20, during the evening peak of a parcel service. Booking a parcel has become slow. \`booking\` calls \`pricing\` and \`routing\` over gRPC, and stores the result in PostgreSQL. This is what you can see:

\`\`\`text
                         17:00     18:20
booking   requests/s       40       110
booking   errors         0.1%      0.1%
booking   p50           180 ms    210 ms
booking   p99           420 ms   4,300 ms
booking   processor       18%       24%
pricing   p99            35 ms     38 ms
routing   p99            60 ms     70 ms
database  processor       22%       41%
\`\`\`

The figures of \`pricing\` and \`routing\` are measured by those services themselves. Nothing was released today. You have logs, traces and a continuous processor profile for every service.

Which signal do you open first, and why that one? Name at least three causes that fit the table. For each, say what you would see in that signal. Why would the other two signals be a worse start?`,
    modelAnswer: `**First: a trace of a slow booking,** picked from those above about 3 seconds, and beside it a trace of a fast one from the same minute.

**Why.** The metrics say that some bookings wait for about four seconds. Nobody in the table is busy: \`booking\` uses 24% of its processors, and the services that it calls say that they are fast. So this is probably waiting, and the question is *where*. A trace shows the time of each step in one request, so it separates the likely causes in a single look.

**What each cause would look like.**

| Cause | In the trace |
| --- | --- |
| \`booking\` waits for a free database connection | A gap of seconds **before** the query starts. The query itself is short |
| The database is slow: a lock, or a bad plan | A long query span |
| \`pricing\` or \`routing\` is slow for the caller, although it says that it is fast: a queue on the way, the network, retries | A long client span in \`booking\`, with a short server span inside it, or several calls one after another |
| Our own code is slow for a few large bookings | A long \`booking\` span with nothing inside it, and no wait. Then a profile is next |

A pool of connections that is full for short moments fits well: the requests almost tripled, the slowest became ten times slower, and no processor is full. The median hardly moved, so most bookings do not wait. The pool is therefore not full all the time, or it is full in one copy only. A lock that only some bookings need would look the same in this table. But that is a hypothesis. The trace decides.

One trace is an example and not a proof. After the first, I look at ten slow ones, or group the slow requests by which step was longest.

**Why not the profile?** A processor profile shows code that runs. Requests that wait do not appear, and at 24% there is little to see. It would look healthy and lead me away.

**Why not the logs?** They are a good second step. If there is one event for each request with the time of every step, they answer the same question for all requests at once. With ordinary lines I would have to rebuild the order of steps from timestamps. I use them next, to ask who is affected.

**The trap in the table.** The p99 of \`pricing\` is measured inside \`pricing\`. It begins when the request arrives there. Time that a call spends on the way, or in a queue before it, is missing. “The other service says that it is fast” does not clear the call.`,
    rubric: [
      {
        id: 'trace-first',
        criterion:
          'Opens a trace of a slow request first, because the open question is where the time goes.',
        points: 2,
      },
      {
        id: 'causes',
        criterion:
          'Names at least three causes that fit, such as waiting for a connection, a slow query or lock, and a slow call to another service.',
        points: 2,
      },
      {
        id: 'separates',
        criterion:
          'Says what each cause would look like in the trace, for example a gap before the query against a long query.',
        points: 2,
      },
      {
        id: 'profile',
        criterion:
          'Explains that a processor profile does not show waiting, and that the low processor load points to waiting.',
        points: 2,
      },
      {
        id: 'own-measure',
        criterion:
          'Notices that a service’s own latency leaves out the time before the request arrives there.',
        points: 1,
      },
      {
        id: 'compare',
        criterion:
          'Compares with a fast request, or checks several slow ones, before believing one trace.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Your team builds a new service, `returns`: a shop’s customer asks to send a parcel back, the service checks the shop’s rules, books a return with an outside carrier over HTTP, and puts a message in a queue for `notifications`. You expect 20 requests a second. There is time for two days of work on telemetry before the launch. What do you record, in which signal, and what do you leave out for now? Say which question each part answers, and name one question that you will still not be able to answer.',
    modelAnswer: `**I begin with the questions, not with the tools.** On launch day I expect these: does it work for users? For which shops does it not? Is it us or the carrier? What happened to this one return?

**Day one: the questions about everybody.**

- **Four numbers** for the service: requests, share of failures, time taken, and how full the part is that fills first. Here that is probably the pool of connections to the carrier. They answer “is something wrong, and since when?”
- The same first three **for calls to the carrier**, separately. They answer “is it us or them?”
- **One probe** from outside, that asks for a return for a test shop every minute. It answers “can anybody reach us?”, also at night when there is no traffic.

**Day two: the questions about somebody.**

- **One event for each request,** with the shop, the parcel number, the result, which rule refused it, the carrier’s answer and time, the number of attempts, the version and the trace ID. At 20 a second and 1 KB each, that is 1.7 GB a day, so I keep all of them.
- **Tracing** from the libraries, without spans of my own at first. The trace ID goes into the message for \`notifications\`, so that the path does not end at the queue. At this traffic I can record every request.

**What I leave out, and why.**

- **Continuous profiling.** The service mostly waits for the carrier, so I do not expect a processor problem. I add it if the first traces show time in our own code.
- **The shop as a label on metrics.** The events answer “which shop?”. Thousands of label values would make the cheapest signal expensive.
- **Special dashboards.** One page with the numbers above, and a saved query for the events.
- **The customer’s name and address.** The parcel number is enough to find them, and what I do not record cannot leak.

**What I still cannot answer.** Why somebody gave up before pressing the button. The server never hears of it. I would need a measurement in the browser, and I would write that down as the first thing to add. Another honest gap: what the carrier does after it said yes.

**How I check it.** Before the launch I make three failures in the test environment: a refused rule, a slow carrier, and a message that is not processed. A colleague who did not build the service has to say from the telemetry alone which is which.`,
    rubric: [
      {
        id: 'questions',
        criterion:
          'Starts from questions, and connects each signal with the question that it answers.',
        points: 2,
      },
      {
        id: 'golden',
        criterion:
          'Has a few numbers for traffic, errors, latency and saturation, and measures the carrier separately.',
        points: 2,
      },
      {
        id: 'event',
        criterion:
          'Writes one detailed event for each request with shop, parcel, result, version and trace ID.',
        points: 2,
      },
      {
        id: 'queue',
        criterion: 'Carries the trace ID through the queue to `notifications`.',
        points: 1,
      },
      {
        id: 'leaves-out',
        criterion:
          'Leaves something out on purpose, with a reason, such as profiling, the shop as a metric label or personal data.',
        points: 2,
      },
      {
        id: 'gap',
        criterion: 'Names a question that stays open, such as users who never reach the service.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
