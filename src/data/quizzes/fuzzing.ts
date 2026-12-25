import type { Quiz } from '../schemas';

export default {
  lesson: 'fuzzing',
  q1: {
    prompt:
      'An electricity supplier calculates its bills in a database procedure. It is slow, 3 seconds for a bill, but auditors have checked it and found it right. A coding agent has rewritten it as a fast function. The price depends on the amount used, in four bands, on the season, and on three kinds of contract. A wrong bill costs money and trust. Which test do you build first?',
    options: [
      {
        id: 'A',
        text: 'Take 500 real bills of last month, remove the names, and check in every change that the new function gives the same sums.',
        correct: false,
        why: 'It is quick to build, and the expected sums are right. Keep a few of them as examples. But last month has one season, and hardly any customer sits exactly at the limit of a band. The 500 bills check the ordinary middle 500 times, and the mistakes of a rewrite are usually at the edges.',
      },
      {
        id: 'B',
        text: 'Let a coverage-guided fuzzer work on the new function every night, and report each crash, each hang and each undeclared error.',
        correct: false,
        why: 'For a parser of unknown files this would be the first choice. This function takes a few numbers, and feedback would soon reach all its lines. The danger here is a wrong sum, and a wrong sum does not crash. The fuzzer would report a clean night.',
      },
      {
        id: 'C',
        text: 'Give generated customers to both versions and compare the sums. Place a third of them at the limits of bands and seasons.',
        correct: true,
        why: 'The old version knows the right answer for every input, so nobody has to write one down, and the generator goes where the mistakes are. The price is time: 100 comparisons take five minutes. So a change gets few of them and the night gets thousands. It also copies what the old version gets wrong, but auditors have checked that one.',
      },
      {
        id: 'D',
        text: 'Check with a million generated customers that no bill is negative, and that using more electricity never makes a bill cheaper.',
        correct: false,
        why: 'It is fast, needs no old version, and belongs beside the comparison. But both rules are weak. A function that charges every customer 4% too little keeps them perfectly, a million times. With a trusted version at hand, you would give away the strongest rule that you have.',
      },
    ],
  },
  q2: {
    prompt: `A wholesaler of medical supplies reads delivery files from 200 suppliers. Every night, a coverage-guided fuzzer calls its function \`readDelivery\` for an hour.

\`\`\`text
                              Monday       Tuesday      Wednesday
failures                           0             0              0
saved inputs loaded            1,864         1,866          1,866
attempts                         7.2 M         151 M          149 M
attempts a second              2,000        42,000         41,400
lines of the reader reached    3,140           212            212
lines of the reader in all     3,900         3,960          3,960
new inputs saved                   2             0              0
\`\`\`

Three changes were merged on Tuesday afternoon:

1. The last line of a file must now hold a checksum of all lines before it. It is checked first.
2. A unit price may have four decimal places instead of two.
3. The night’s jobs run on a new machine.

A colleague writes: “Three clean nights, and more than 300 million attempts. We no longer need a person to check the first file of a new supplier.”

What has happened, and how do you confirm it? What else could it have been? What do you answer, and what do you change?`,
    modelAnswer: `**What has happened.** Since Tuesday, the fuzzer has not come past the first check. It takes a saved file, changes it a little, and the checksum no longer fits. The reader refuses the file at once. That explains everything in the table: attempts are 21 times as fast because they end early, and only 212 of 3,960 lines are reached, 5% in place of 81%. The 1,866 saved files are from before the change, so they have no checksum either.

**How I confirm it.** I count the answers of one short run by kind. I expect nearly all of them to be “wrong checksum”. Then I take one saved file, add the right checksum by hand, and call the reader. If it reaches the later lines, the door is the only problem.

**What else it could have been.**

| Suspect | Why I doubt it | What would show it |
| --- | --- | --- |
| The saved inputs are missing | 1,866 were loaded | The count in the table |
| The new machine is simply faster | A faster machine does not reach fewer lines | Monday’s code on the new machine: 3,140 lines again |
| The counters were not built in properly | Then the lines would fall, but the speed would hardly rise 21 times | The same experiment |

**What I answer.** “Monday’s night was a real test. Tuesday’s and Wednesday’s tested one check, 300 million times. The new decimal places have **not been fuzzed at all**. Please keep the person. Even a good night only shows that the reader does not crash. It does not show that a quantity is right.”

**What I change.**

1. The function that the fuzzer calls puts the right checksum on each file, after changing it and before reading it. The reader itself gets no switch to turn the check off, because one day it would be off in production.
2. An ordinary test shows that a wrong checksum is refused.
3. The saved files get a checksum too, and some of them prices with four decimals. Then a long run makes up for the two lost nights.
4. The night’s report shows the lines reached beside the failures. If they fall by more than a tenth, the night counts as failed.
5. A property for the content: write a delivery, read it back, and get the same delivery.`,
    rubric: [
      {
        id: 'door',
        criterion:
          'Explains that changed files fail the new checksum, so nothing behind it is tested any more.',
        points: 3,
      },
      {
        id: 'signals',
        criterion:
          'Uses both signals together: far fewer lines reached, and far more attempts a second.',
        points: 2,
      },
      {
        id: 'confirm',
        criterion:
          'Confirms it with an experiment, and names one that would clear the new machine or the counters.',
        points: 2,
      },
      {
        id: 'answer',
        criterion:
          'Corrects the colleague: two nights are worthless, the new decimals are untested, and the person stays.',
        points: 1,
      },
      {
        id: 'repair',
        criterion:
          'Makes valid checksums in the test, without a switch in the reader, and tests the refusal separately.',
        points: 1,
      },
      {
        id: 'alarm',
        criterion: 'Lets the night fail when the reached lines fall.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A chain of 120 bicycle repair shops has an API with 60 routes and an OpenAPI description. One route, \`POST /quotes\`, calculates the price of a repair from parts, working time, a discount for members and a discount code. It is a function of 200 lines without a database, and it has been wrong twice this year.

Staging allows 20 requests a second. Two other teams use it during the day. It sends real text messages to the telephone number in a booking.

A colleague proposes: “We send random strings to all 60 routes, eight hours every night. Every \`500\` is a bug.”

What would you build? Say what you test in memory and what through the API, which rules tell you that something is wrong, how the inputs are made, how long it runs, what happens with a find, and what a clean night does not prove.`,
    modelAnswer: `**The proposal is a start, with three gaps.** Random strings are refused at the first check, so almost nothing behind it is tested. A wrong price is a \`200\`, and nobody would see it. And the bookings would send text messages to strangers.

**The sum decides where to test the price.** Eight hours at 20 a second are 576,000 requests, or 9,600 for each route. In memory, at a millisecond each, the same eight hours give almost 29 million quotes. So the price is tested as a function.

**Part 1: the quote, in memory**

- No price is below zero, and none is higher than the price without discounts.
- The order of the parts does not matter.
- The strongest rule: a slow version, written from the price list by somebody who has not read the function, gives the same price.
- “One more part never makes it cheaper” sounds right. But is there a discount from €100? Then it is wrong. I ask the business before I write it.

The generator makes one quote in three at an edge: no parts, a discount of 100%, a code on its last day, both discounts at once, a sum exactly at a limit. I count how often that happens. The two mistakes of this year become ordinary tests on the first day.

**Part 2: the API, from its description**

Inputs come from the schema, most of them valid, some with one mistake. Wrong is: any \`5xx\`, a status or a body that the description does not promise, a broken request that is accepted, and a valid one that is refused.

Before the first night, the text messages of staging go to a fake, and I agree the hours and the limit with the two other teams. I stay at 10 a second, so that something is left for people who work late. The test accounts are invented, and their records are deleted afterwards.

**Time**

| When | What |
| --- | --- |
| Each change | All earlier finds, and 100 values for each rule of the quote. Seconds |
| Each night | The quote for an hour, the API for four hours. New seed, printed |

**A find** is repeated with its seed, shrunk, and gets an owner. The shrunk input becomes a test with a fixed expected value. Then I ask where else the same cause exists.

**What a clean night does not prove.** That one shop cannot read the bookings of another: the schema does not know who owns what, so that needs its own tests. That actions in a strange order are safe. And that the price list itself is right.`,
    rubric: [
      {
        id: 'where',
        criterion:
          'Tests the price as a function in memory, and gives a number for how much more that allows.',
        points: 2,
      },
      {
        id: 'rules',
        criterion:
          'Names at least three rules for the price, one of them a comparison with a simple version.',
        points: 2,
      },
      {
        id: 'inputs',
        criterion:
          'Makes inputs that get past the first check and favour the edges, and measures how often.',
        points: 2,
      },
      {
        id: 'schema-oracle',
        criterion:
          'Uses the schema to judge answers, not only a `500`, and says that a wrong price passes it.',
        points: 1,
      },
      {
        id: 'harmless',
        criterion:
          'Stops the text messages first, and agrees the load and the hours with the other teams.',
        points: 2,
      },
      {
        id: 'finds-and-limits',
        criterion:
          'Turns each find into an ordinary test, and names what a clean night leaves open.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
