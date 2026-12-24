import type { Quiz } from '../schemas';

export default {
  lesson: 'deterministic-tests',
  q1: {
    prompt:
      'A suite has 900 tests, and there are 30 merges a day. When the code is fine, a run is still red 37% of the time, and people press “run again”. Fourteen tests cause almost all of this. Two of them protect payment. What do you do first?',
    options: [
      {
        id: 'A',
        text: 'Turn on two automatic retries for the whole suite, count the retries on a dashboard, and look at the worst tests every month.',
        correct: false,
        why: 'It stops the pain today, and the dashboard is a good idea. But it covers all 900 tests to help with 14, and a rare real fault now passes as easily as noise. A monthly look has no owner, so the count usually grows.',
      },
      {
        id: 'B',
        text: 'Take twelve out of the gate but keep running them, each with an owner and a date, and repair the two payment tests now, before other work.',
        correct: true,
        why: 'The gate means something again within a day, and nothing is hidden. The two that guard money keep guarding it. The cost is a time with less protection for twelve cases, and somebody must enforce the dates.',
      },
      {
        id: 'C',
        text: 'Delete the fourteen tests, because people already ignore them, and write new and smaller tests when a fault reaches production.',
        correct: false,
        why: 'Deleting is right for a test that nobody can defend, and smaller tests are often the cure. But nobody has looked at the causes yet. Some of the fourteen may be reporting a real race, and two of them protect payment.',
      },
      {
        id: 'D',
        text: 'Stop all feature work until the fourteen are repaired, so that the whole team feels the problem and learns how to avoid it.',
        correct: false,
        why: 'It takes the problem seriously, and all causes would be found. But fourteen tests need a few people, not everybody, and the length of the stop is unknown. The other 886 tests are good enough to work with.',
      },
    ],
  },
  q2: {
    prompt: `A support tool stores chat messages in PostgreSQL. Since 3 March, one test is unreliable. That day, the team merged “run each integration test in a transaction and roll it back”, which made the suite four times faster.

\`\`\`sql
CREATE TABLE message (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id int NOT NULL,
  body text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now()
);

-- latestMessage(conversationId)
SELECT body FROM message
WHERE conversation_id = $1
ORDER BY sent_at DESC, id DESC
LIMIT 1;
\`\`\`

\`\`\`ts
test('shows the latest message', async () => {
  await addMessage(7, 'Where is my parcel?');
  await addMessage(7, 'Found it, thanks');
  expect(await latestMessage(7)).toBe('Found it, thanks');
});
\`\`\`

\`\`\`text
last 40 runs on main, retries: 2
  passed at first attempt    21
  flaky (passed on a retry)  14
  failed all three            5

expected: "Found it, thanks"
received: "Where is my parcel?"
\`\`\`

A developer proposes a pause of 50 ms between the two messages. Separately, the support team has a complaint. After a customer’s old chats are imported, some conversations are in the wrong order. The import calls \`addMessage\` for every message, with one transaction per conversation.

What is the cause, and do the numbers fit it? What do you do first? What is the lasting repair, and what do you say about the pause?`,
    modelAnswer: `**The cause.** In PostgreSQL, \`now()\` is the start time of the transaction, and it does not move while the transaction runs. Since 3 March, both messages in the test are written in one transaction, so they have exactly the same \`sent_at\`. Then \`id DESC\` decides, and the id is random. The query returns one of the two by chance.

**The numbers fit a coin.** Each attempt fails with a chance of 1/2. In 40 runs we expect 20 to pass at once, 5 to fail three times (40 × 1/8), and the other 15 to be “flaky”. We see 21, 5 and 14. This also says that it is not a slow machine: timing problems are rarely this even.

**The product has the same fault.** The import writes a conversation in one transaction, so all its messages get the same time, and their order is random. The test was not wrong. It showed the complaint in advance.

**What I do first.**

1. Connect the test with the complaint, and treat it as a fault in the product, with an owner. I do not quarantine it as noise.
2. Stop imports until the repair is out. Each one writes more messages whose order is lost.
3. Make the failure certain: write ten messages in one transaction, and expect them back in order. By chance, that is right once in 3.6 million.

**The lasting repair.** Two things were mixed: *when* a message was sent, and *in which order* it was written.

\`\`\`sql
ALTER TABLE message
  ADD COLUMN seq bigint GENERATED ALWAYS AS IDENTITY;
-- ORDER BY sent_at DESC, seq DESC
\`\`\`

The import must also write the **original** time from the old system into \`sent_at\`, and insert in the original order. On a large live table, adding this column rewrites the table and blocks it meanwhile, so I would plan it as a migration in steps.

**What this does not repair.** Messages that are already imported have lost their order in our table, and \`seq\` for old rows proves nothing. They must be imported again, from the source.

**The pause** changes nothing at all: \`now()\` stands still for the whole transaction, however long we wait. \`clock_timestamp()\` as the default would make the test green, because it reads the real clock. But then imported messages would carry the time of the import, so customers would still see wrong times. Going back to tests without a transaction would only hide the fault again.

I would also set the retries to one, and let a flaky result stop the run. With two retries, 35 of 40 runs were green with a fault in the product.`,
    rubric: [
      {
        id: 'now',
        criterion:
          'Explains that `now()` is fixed for the whole transaction, so both messages have the same `sent_at`.',
        points: 2,
      },
      {
        id: 'random-id',
        criterion:
          'Sees that the random `id` then decides the order, and that about half of the attempts, or 1 in 8 runs with three attempts, should fail.',
        points: 2,
      },
      {
        id: 'product',
        criterion:
          'Connects it with the import: the product has the same fault, so the test is right.',
        points: 2,
      },
      {
        id: 'first',
        criterion:
          'First action: treat it as a product fault, stop imports, or make the failure certain. Not a quarantine or more retries.',
        points: 1,
      },
      {
        id: 'repair',
        criterion:
          'Lasting repair: an increasing column to break ties, and the original times written by the import.',
        points: 2,
      },
      {
        id: 'pause',
        criterion: 'Says that the pause cannot help, because the time does not move.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'An energy supplier has an app and six services in four teams. Customers with a smart meter pay a price for each half-hour, and a cheap night price from 00:30 to 04:30, local time. The suite has 1,600 small tests, 300 integration tests that share one test database, and 100 browser tests. It runs on eight parallel machines. When the code is fine, a run is red 45% of the time, and people press “run again”. The last 60 false alarms were sorted: 27 from rows of other tests, 17 from fixed pauses in browser tests, 9 from the test system of an outside price provider, 5 around midnight or on days when the clocks change, and 2 unexplained. Applying all migrations to an empty database takes 90 seconds. You have six weeks and two people. The target: at least 90% of runs are green when the code is fine. What do you do, in which order, and what happens to flaky tests in the meantime?',
    modelAnswer: `**First, the arithmetic.** 45% red means 55% green. If false alarms come independently, that is about 0.6 of them per run (−ln 0.55). For 90% green I may have about 0.1 (−ln 0.90). So I must remove more than four fifths of the noise.

| Causes removed | Left of 60 | Green runs |
| --- | --- | --- |
| Rows | 33 | about 72% |
| Rows, pauses | 16 | about 85% |
| Also the provider | 7 | about 93% |

Three causes are enough for the target. No single one is.

**The five clock failures come first, although they are few.** The others are noise in the tests until somebody shows otherwise. These may be a fault in the bill. A day when the clocks change has 46 or 50 half-hours, not 48, and the night price begins at 00:30 *local* time. If the code counts 48, customers pay a wrong price twice a year. I spend two or three days: pass the time into the price calculation, and test both change days, the minutes around midnight, and 00:30 and 04:30 exactly.

**The order.**

1. **Week 1: the clock, and evidence.** As above. Every failure report now has the time, the seed, the machine and the order.
2. **Weeks 1 to 3: the shared database (27).** Migrate one template database once, for 90 seconds, and copy it for each of the eight machines. Do not migrate eight times. Inside each copy, a test runs in a transaction and rolls back. The few tests that commit, or need two connections, create their own customer and meter.
3. **Weeks 3 and 4: the pauses (17).** Replace each pause with an assertion that waits for what the user sees. A lint rule then forbids fixed pauses in browser tests.
4. **Week 5: the provider (9).** Answer in its place at the network, including late, missing and negative prices. A daily job asks the real test system and compares the shape. It opens a ticket, and blocks nobody.
5. **Week 6: reserve,** and the two unexplained ones.

**Flaky tests in the meantime.** One retry, whose only task is to put the name “flaky” on a test. In the first weeks a flaky result does not stop the run, because at 45% nobody could work. It opens a ticket with an owner and two weeks. At most ten tests are in quarantine. Tests of prices and bills may not go there. When 90% of runs are green without a retry, a flaky result stops the run. New tests must first pass 50 repeats in random order.

**How I know that it worked.** The share of runs on unchanged code that are green at the first attempt. A flaky result counts as red here, or the retry alone would reach the target. I run the main branch 40 times each night without a change. At 90% I expect about 4 red runs. I also count how often people press “run again”.

**The trade-off.** The template and the transactions cost almost half of the time, and customers see nothing of it. And with the provider replaced, we could miss a change for up to a day. I accept that: it is better than nine false alarms, and the daily job says exactly what changed.`,
    rubric: [
      {
        id: 'arithmetic',
        criterion:
          'Uses the numbers to show that several causes must go, for example that rows and pauses alone do not reach 90%.',
        points: 2,
      },
      {
        id: 'clock',
        criterion:
          'Treats the clock failures as a possible fault in the bill, passes the time in, and tests days with 46 and 50 half-hours.',
        points: 2,
      },
      {
        id: 'data',
        criterion:
          'Isolates data: a copy of a migrated template per machine, with transactions or unique data inside, and says which tests need something else.',
        points: 2,
      },
      {
        id: 'waiting',
        criterion: 'Replaces fixed pauses with waiting for a condition, not with longer pauses.',
        points: 1,
      },
      {
        id: 'provider',
        criterion:
          'Answers in place of the provider, and checks the real one on a schedule that does not block merges.',
        points: 1,
      },
      {
        id: 'meantime',
        criterion:
          'Gives flaky tests an owner, a date and a limit, and says when a flaky result begins to stop the run.',
        points: 1,
      },
      {
        id: 'measure',
        criterion: 'Measures green runs on unchanged code, and names a trade-off.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
