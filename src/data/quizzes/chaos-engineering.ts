import type { Quiz } from '../schemas';

export default {
  lesson: 'chaos-engineering',
  q1: {
    prompt:
      'A hotel booking site shows recommendations beside its search results. The design says that search works without them: the call has a time limit of 300 milliseconds, written six months ago, and nobody has seen it act. The site has good graphs of completed searches, people on call, and no experience with experiments. What is the best first experiment?',
    options: [
      {
        id: 'A',
        text: 'In production at the busiest hour, end random copies of random services, and see whether completed searches stay at their usual level.',
        correct: false,
        why: 'Production at the peak is the most truthful place, and completed searches are the right thing to watch. But the fault does not touch the belief in question, any service can be hit, and a team without practice would learn to stop an experiment while customers wait.',
      },
      {
        id: 'B',
        text: 'In the test environment, switch the recommendations service off, check that search still answers, and repeat it on every release.',
        correct: false,
        why: 'It is cheap, safe and repeated, and it is worth having. But a service that is off refuses the connection at once, so the time limit is never needed. The test would pass even if the 300 milliseconds covered only connecting.',
      },
      {
        id: 'C',
        text: 'With two senior engineers, review every time limit and fallback in the search path, and correct the settings before anything is injected.',
        correct: false,
        why: 'A review on paper is a good first step, and weaknesses that it finds should be fixed first. But it compares the code with what people believe about the code. The question is whether the limit acts, and only running it can answer that.',
      },
      {
        id: 'D',
        text: 'In the test environment with peak traffic, delay recommendations by two seconds, with a written prediction for searches and a limit for stopping.',
        correct: true,
        why: 'It tests the belief itself: a slow dependency, enough traffic to fill a pool, and a number that can be wrong. The cost is a load generator and a morning of work. It does not prove that production behaves the same way, so a small share of real users comes next.',
      },
    ],
  },
  q2: {
    prompt: `A company sells concert tickets. Its objectives for the ticket database are: back within 5 minutes, and no sale lost. In a drill in the test environment, with constant traffic, the team cuts the primary database off the network. Packets to it are dropped, without a reply.

\`\`\`text
10:00:00 network of old primary cut
10:00:35 standby promoted, accepts writes
10:00:40 database name points to new primary
10:00:45 api: pool 20 in use, 0 idle, 31 waiting
10:00:45 api: timeout when trying to connect
10:04:00 alert: ticket sales failing
10:05:00 api: pool 20 in use, 0 idle, 29 waiting
10:15:41 api: read ETIMEDOUT (20 times)
10:15:44 api: pool 20 open to new primary
10:15:50 ticket sales back to normal
\`\`\`

\`\`\`text
newest sale, old primary: 88412
newest sale, new primary, before 10:15: 88409
\`\`\`

The settings of the API’s connection pool (node-postgres):

\`\`\`ts
new Pool({
  host: 'tickets-db',
  max: 20,
  connectionTimeoutMillis: 2000,
  statement_timeout: 3000,
});
\`\`\`

The report says: “Failover took 35 seconds. Objective met.”

Were the objectives met? Explain why sales did not return when the new primary was ready. What would be your first action if this happened in production, and what is the lasting fix? What do you change in the way the drill is judged?`,
    modelAnswer: `**Neither objective was met.** Sales failed from 10:00:00 to 10:15:50. That is 15 minutes and 50 seconds, against 5 minutes. The 35 seconds measure the promotion of the standby, which no customer can see. And three sales, 88410 to 88412, exist only on the old primary, against an objective of none.

**Why sales did not return.** Within seconds of the cut, all 20 connections had sent a query to the old primary. Nothing answered, not even with a refusal, so each query waited. The pool had no free place, so it never opened a connection to the new address. The new primary was ready, and nobody called it. At 10:15:41 the operating system gave up on the old connections. Three seconds later the pool had opened new ones, and by 10:15:50 sales were back to normal.

The two limits in the settings do not help. \`connectionTimeoutMillis\` covers getting a connection, so new requests failed after 2 seconds, and the 20 old queries stayed where they were. \`statement_timeout\` is enforced by the database server, and that server could not be reached.

**First action in production.** Restart the API copies, a few at a time. New processes open new connections, and these go to the new primary. First check that the old primary really is cut off and cannot take writes, or there would be two databases that both sell tickets.

**The lasting fix.**

1. A limit on the client’s side for every query: \`query_timeout: 3000\`. After an error of this kind, the connection must be thrown away and not returned to the pool. A transaction that takes its own connection has to do that itself, with \`client.release(true)\`.
2. An alert after about one minute of failing sales. At 10:04 only one minute of the objective was left, so recovery must not depend on a person at all.
3. For the lost sales, a decision. With synchronous replication, a sale is confirmed only when the standby has it. Every sale becomes a little slower, and sales can stop when the standby is ill. If the business does not want that, it should write down a small loss as the objective, and a way to find those customers.

**How the drill is judged.** The clock starts at the first failed sale and stops when sales are normal again. The report shows both objectives, with the numbers of the newest sale on both sides. Then the same drill is repeated after the fix, with packets dropped again. A clean shutdown of the primary would close the connections and hide this fault.`,
    rubric: [
      {
        id: 'time',
        criterion:
          'Says that the time objective was missed: about 15 minutes and 50 seconds from the first failure, not 35 seconds.',
        points: 2,
      },
      {
        id: 'loss',
        criterion:
          'Sees that three sales are missing on the new primary, and offers a decision, such as synchronous replication or another objective.',
        points: 1,
      },
      {
        id: 'cause',
        criterion:
          'Explains that all 20 connections waited for a server that never answered, so the pool could not open new ones.',
        points: 2,
      },
      {
        id: 'limits',
        criterion:
          'Explains why the two existing limits did not help: one covers getting a connection, the other is enforced by the server that is gone.',
        points: 1,
      },
      {
        id: 'first',
        criterion:
          'First action: restart the API copies, or close their connections. It does not touch the new primary.',
        points: 1,
      },
      {
        id: 'fix',
        criterion:
          'Lasting fix: a limit on the client’s side for every query, and connections that are thrown away after it.',
        points: 2,
      },
      {
        id: 'judge',
        criterion:
          'Judges the drill from the first failed sale to normal sales, and repeats it with the same silent failure.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `An airline runs its check-in system in two regions. At the morning peak, region A handles 600 check-ins a minute and region B handles 400. At 14:00 the total is 250. Region B has been load-tested up to 700 a minute. Each of the 12 airports is assigned to one region, and the smallest has 2% of the traffic. Data is copied between the regions with a delay of up to 40 seconds.

The team’s objectives are to recover from the loss of a region within 15 minutes, and to lose at most one minute of data. The contract with the airports promises 30 minutes, with a penalty. The last failover was 14 months ago: 23 manual steps, which took 50 minutes. If check-in is down, staff can use paper lists for about 20 minutes before flights are delayed.

A director wants to switch off region A next month, at the morning peak, “to prove that we are resilient”. You have five engineers and three months. What do you do, in which order, with which limits, and what may the director say at the end?`,
    modelAnswer: `**I say no to next month’s plan, and yes to the goal.** At the peak, region B would receive 600 + 400 = 1,000 check-ins a minute, and it is tested to 700. The last failover took 50 minutes: past our objective of 15, past the contract’s 30, and past the 20 that paper lists can cover. We know that it would fail, so it is not an experiment. It is an outage with a date.

**Month 1: fix what we know.**

- Raise region B to 1,250 a minute, which is the full peak plus 25%, and show it with a load test. Region A needs the same, because it may have to carry B.
- Turn the 23 steps into one procedure that a script runs, with one human decision at the start. Practise going back as well.
- Add a graph and an alert on completed check-ins per airport. Without it we could not see harm in time to stop.
- Go through the plan on paper with the airports and with support.

**Month 2: the test environment, then one airport.** First we cut a whole region in the test environment, with traffic like the peak, and time it. Then we move the smallest airport, 2% of the traffic and about 20 check-ins a minute at the peak, from A to B and back. We do this on a quiet afternoon, and then in a morning.

**Month 3: production.**

- **Tuesday, 14:00.** Move all of A’s airports. The total is 250 a minute, so B could carry it even today.
- **Two weeks later, at the peak,** if the first one met its prediction. That one answers the question about capacity. If the first one failed, we repair and repeat it, and the peak waits.

**The card for each run.** Steady state: completed check-ins a minute, for each airport. Hypothesis: within 15 minutes of the cut, at least 95% of the usual number complete, and no more than 60 seconds of data is missing. Stop: any airport under 80% for 5 minutes after the switch, or 12 minutes without recovery. Then we go back to A, which is still running and only without traffic. One named person stops, and does nothing else. The airports have paper lists ready, and nobody runs this in a holiday week.

**What I would not do yet.** I would not really destroy region A. We take its traffic away and block its connections, so that the way back stays open. That leaves a gap: a real loss also takes data that has not been copied yet. With a delay of up to 40 seconds we expect to meet the objective of one minute, and we check it by comparing the newest records on both sides at the moment of the cut.

**What the director may say.** “On this date, at the morning peak, we moved all check-ins to one region in so many minutes, and lost so many seconds of data.” Not “we are resilient”, and not that the contract is proven for every failure. It is one kind of failure, on one day. We repeat it every quarter, because traffic grows and people leave.

**The trade-off.** I spend a month on repairs before there is anything to show, and pay for capacity that is idle on most days. In return, the first real test has a fair chance to pass, and harms at most a small airport if it does not.`,
    rubric: [
      {
        id: 'capacity',
        criterion:
          'Calculates that region B would receive 1,000 a minute and is tested to 700, so failure at the peak is already known.',
        points: 2,
      },
      {
        id: 'known',
        criterion:
          'Refuses or delays the first plan, and fixes capacity and the 50-minute manual procedure before any experiment.',
        points: 2,
      },
      {
        id: 'steps',
        criterion:
          'Grows the blast radius in steps: test environment, the smallest airport, a quiet hour, and only then the peak.',
        points: 2,
      },
      {
        id: 'card',
        criterion:
          'Gives a steady state that customers notice, a prediction with numbers, stop conditions and a person who stops.',
        points: 2,
      },
      {
        id: 'objective',
        criterion:
          'Keeps the objective of 15 minutes apart from the contract’s 30, and checks the data loss as well as the time.',
        points: 1,
      },
      {
        id: 'claim',
        criterion:
          'Limits what the director may claim to what was tested, and repeats the exercise.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
