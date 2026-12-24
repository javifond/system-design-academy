import type { Quiz } from '../schemas';

export default {
  lesson: 'distributed-tracing',
  q1: {
    prompt:
      'An online bookshop has a service, `indexer`, that keeps the search index up to date. It reads up to 80 changes at a time from a queue. They come from many requests: a price change, a new book, a review. Then it writes all of them with one call to the search engine. Editors complain that some changes appear late, and support wants to go from one request to what happened to it. How do you trace the consumer?',
    options: [
      {
        id: 'A',
        text: 'Make the batch a child of the first message’s sender, so that at least one request can be seen from beginning to end.',
        correct: false,
        why: 'It is one line of code, and for batches of one it is even right. But a span has only one parent, so the other 79 requests end at the queue. The first request is blamed for the work of all 80, and its trace shows a cost that it did not cause.',
      },
      {
        id: 'B',
        text: 'Start a new trace for each batch, and store the 80 book numbers in one attribute, so that support can search for them.',
        correct: false,
        why: 'The idea of a separate trace is right, and a search by book number may work. But nothing connects the batch to the 80 requests. A book with three changes in a minute gives three matches, and nobody can tell which request led to which. The wait of each message is missing too.',
      },
      {
        id: 'C',
        text: 'Start a new trace for each batch, with a link to the sender of each message, and record on the link how long it waited.',
        correct: true,
        why: 'The batch really has 80 causes, and links are made for that. Support can go from a request to its batch, and the wait on each link shows which changes were late, and that the queue was the reason. The costs: one more click, and a tool that can follow links in both directions. 80 links also stay under the default limit of 128.',
      },
      {
        id: 'D',
        text: 'Create one span for each message under its own sender, and give each of them an equal share of the time of the call.',
        correct: false,
        why: 'Every request gets a complete tree, which is pleasant to read. But the times are invented. A call of 400 ms would appear as 80 steps of 5 ms, and no step ever took 5 ms. Whoever looks for the slow call will not find it, because it is in no trace.',
      },
    ],
  },
  q2: {
    prompt: `An online bookshop has the services \`search\`, \`catalogue\` and \`stock\`. \`search\` finds book numbers in its own index, then calls \`catalogue\` over gRPC for titles and prices. Since this morning, search pages are slow:

\`\`\`text
                         yesterday    today
search     requests/s          100      100
search     errors             0.1%     0.1%
search     p50              180 ms   370 ms
search     p99              420 ms 2,400 ms
catalogue  requests/s          200    2,460
catalogue  p99               12 ms     8 ms
catalogue  processor           20%      45%
stock      p99               15 ms    15 ms
\`\`\`

Three things happened since yesterday. \`search\` was released at 08:00. A price comparison site, which calls \`catalogue\` directly, was connected at 08:15. And the network team replaced a load balancer at 08:30. A normal page shows 20 books. About 2 in 100 requests ask for 200 books, for an export. You have metrics, logs, and traces of all requests.

Which signal do you open first, and why that one? What would you see for each likely cause? What would you check before you believe the first result?`,
    modelAnswer: `**First: a trace of a slow search from today,** and beside it one from yesterday with the same number of books.

**Why.** Two numbers moved together: \`search\` is slower, and \`catalogue\` gets 12 times as many calls. The metrics cannot say who makes those calls, or whether they have anything to do with the slow pages. In a trace I see each call that one search made, how often, in which order and with which result. That separates all three suspects.

**What each cause would look like.**

| Cause | In the trace of one slow search |
| --- | --- |
| The new release asks for each book on its own | Many short \`catalogue\` calls with different book numbers, one after another. About 20 on a normal page and 200 in an export |
| The new load balancer loses calls, and \`search\` retries | The same book numbers again, with an error or a timeout on the earlier call |
| The comparison site makes the calls | Still about two calls for each search. Then the load is somebody else’s, and I look at who calls \`catalogue\`, and separately at where this search spends its time |
| Calls wait on the way, because \`catalogue\` is overloaded | Two calls, with a long client span around a short server span |

**My guess is the first.** With 98 pages of 20 books and 2 of 200 a second, one call for the list and one for each book gives 98 × 21 + 2 × 201 = 2,460 calls. That is exactly the table. And 19 more calls of about 10 ms each explain why the p50 grew by 190 ms. But the trace decides, not the guess.

**The trap.** \`catalogue\` looks better than yesterday: its p99 fell from 12 to 8 ms, because the many new calls are small. Its team will say, correctly, that it is fast. No single call is slow. The number of calls is the problem, and no p99 shows that.

**Before I believe it.** One trace is an example. I count the \`catalogue\` spans for each search, grouped by the version of \`search\`. If the new version has 21 and the old one 2, I put the old version back. The repair is one call for all the books of a page, and a test that fails when a page makes more than a few calls.

**Why not start elsewhere?** Logs of \`catalogue\` would show many fast, successful requests. A profile of \`search\` would show little, because it is waiting. More metrics would describe the same two curves again.`,
    rubric: [
      {
        id: 'trace-first',
        criterion:
          'Opens a trace of a slow search first, because it shows which calls one search made, in which order and with which result.',
        points: 2,
      },
      {
        id: 'per-item',
        criterion:
          'Describes the pattern of one call for each book: many short calls, with different numbers, one after another.',
        points: 2,
      },
      {
        id: 'others',
        criterion:
          'Says what at least two other causes would look like, such as repeated calls after errors, or two calls while the load comes from the comparison site.',
        points: 2,
      },
      {
        id: 'fast-service',
        criterion:
          'Explains why `catalogue` looks healthy: each call is fast, and the number of calls is the problem.',
        points: 2,
      },
      {
        id: 'compare',
        criterion:
          'Does not rely on one trace: compares with yesterday, or counts calls for each search and version.',
        points: 1,
      },
      {
        id: 'repair',
        criterion:
          'Puts the old version back first, or replaces the many calls with one for the whole page.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `You work on a hotel booking platform with nine services. All of them have automatic instrumentation. Travel agencies call your public API over HTTP. Two of them already send a \`traceparent\` header, always with the flag \`01\`. After a booking, a job in a queue passes it to the hotel’s own system over HTTP. That system is sometimes down, so the job may retry for up to six hours.

Support wants to find out what happened to one booking. A colleague proposes three things: continue the agencies’ traces, keep the whole six hours in one trace, and put the guest’s e-mail address in baggage, “so that every service has it on its spans”.

What do you decide on each of the three, and what do you add by hand to the automatic instrumentation? How do you check that it works?`,
    modelAnswer: `**1. The agencies’ traces: no, but I link to them.** At the public API I start a new trace. The incoming one goes on the first span as a link. If I continued it, an outsider would choose my trace IDs, and with the flag \`01\` on every request also how much I record and pay for. With the link, I can still find the request when an agency sends me its ID. Between our nine services we continue the trace as usual.

**2. Six hours in one trace: no.** The booking itself is one trace, from the API to the message in the queue. Each attempt to reach the hotel is a trace of its own, linked to that booking. The guest waits for the first part, and nobody waits for the second. One trace of six hours would have a total time that says nothing, and it would never look finished. The price is one more click, so the search in point 4 must work.

**3. The e-mail address in baggage: no.** The libraries send baggage on automatically, so it would also go to the hotel’s system, and every service and proxy on the way could store it. We need something to search for, and the booking number does that. It is an attribute on spans, and I could even pass it as baggage inside our network. At the border I remove all baggage, in both directions: outgoing, and incoming, because anybody can write it.

**4. What I add by hand.**

- The **booking number** on the entry span of each service and on each attempt. That is what support has.
- In the **job**: the number of the attempt, the time waited since the booking, and the hotel’s answer in business words: accepted, refused, not reachable. “We will try again” is not a success.
- The **context in the message**, also when a job is put back. That code is ours, so no library does it. One function does all the sending.
- Span names stay general: \`process hotel.bookings\`, without the number.

I add no other spans until a trace shows a gap.

**5. How I check it.** A test sends a booking with a false hotel that fails twice and then accepts. It expects three attempt traces, each with a link to the booking, and one search by booking number that finds all of them. A second test looks at the request to the hotel, and expects no baggage. Then somebody from support tries to answer a real question without my help.

**What stays invisible:** what the hotel’s system does after it accepts. I would write that down, and ask whether they can return a number of their own.`,
    rubric: [
      {
        id: 'edge',
        criterion:
          'Starts a new trace at the public API and links to the incoming one, with a reason such as cost, abuse or false IDs.',
        points: 2,
      },
      {
        id: 'long-wait',
        criterion:
          'Gives each attempt its own trace with a link to the booking, and explains why one trace of six hours is a poor picture.',
        points: 2,
      },
      {
        id: 'baggage',
        criterion:
          'Keeps the e-mail address out of baggage, because it is passed on automatically, also to outsiders, and proposes the booking number.',
        points: 2,
      },
      {
        id: 'by-hand',
        criterion:
          'Adds what libraries cannot know: the booking number, the attempt, the time waited and the result in business words.',
        points: 2,
      },
      {
        id: 'requeue',
        criterion: 'Carries the context in the message, also when a job is put back for a retry.',
        points: 1,
      },
      {
        id: 'check',
        criterion:
          'Checks with a test or a trial that a failed and repeated job can be followed, and that no baggage leaves.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
