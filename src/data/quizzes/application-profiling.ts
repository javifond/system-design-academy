import type { Quiz } from '../schemas';

export default {
  lesson: 'application-profiling',
  q1: {
    prompt: `A travel insurer runs its quote service on Node.js, in eight identical copies. One copy looks like this in a busy hour:

| Fact | Value |
| --- | --- |
| Requests | 40 a second |
| 98% of them: a simple quote | 5 ms of calculation |
| 2% of them: a group quote | 600 ms of calculation, in one callback |
| Processor cores in the container | 2, and the second is nearly idle |
| Garbage collection | 3% of processor time, longest pause 8 ms |
| p99 of a simple quote | 2.6 s; the target is 100 ms |

The bill should not grow. Which change brings the simple quotes to their target?`,
    options: [
      {
        id: 'A',
        text: 'Start the group calculation inside `Promise.all`, so that simple quotes can run beside it.',
        correct: false,
        why: 'A promise does not create a thread. The 600 ms of calculation still run in one piece on the event loop, and everybody else waits. Starting work together helps when the work is waiting, and this work is calculating.',
      },
      {
        id: 'B',
        text: 'Run sixteen copies in place of eight, so that fewer simple quotes meet a long calculation.',
        correct: false,
        why: 'It helps a little and doubles the bill. Today a copy is blocked for 0.8 × 600 = 480 ms of each second, 48% of the time. With twice the copies it is still blocked for 24% of the time. The p99 looks at the slowest 1%, so it is still about a second.',
      },
      {
        id: 'C',
        text: 'Give the group calculation to a small pool of worker threads, which use the second core.',
        correct: true,
        why: 'The event loop keeps only the simple quotes: 39.2 × 5 = 196 ms of work each second, about 20% busy. The 480 ms of group quotes run on the core that is idle and already paid for. A group quote still takes 600 ms. The total work, and the bill, stay as they are.',
      },
      {
        id: 'D',
        text: 'Allow each copy twice as much memory, so that garbage collection stops it less often.',
        correct: false,
        why: 'More room does make collection cheaper, and it is the right cure when collection is the problem. Here it takes 3% of the processor time, and its longest pause is 8 ms. That cannot explain a delay of seconds.',
      },
    ],
  },
  q2: {
    prompt: `A company tracks parcels for online shops. The bill for November is 20% higher than in October:

\`\`\`text
                              October     November
Parcel events             900 million  918 million

Service tracking              $12,000      $19,600
Other services                 $9,000       $9,200
Database                       $8,000       $8,000
Telemetry                      $5,000       $5,100
Data transfer                  $4,000       $4,100
Other                          $2,000       $2,000
Total                         $40,000      $48,000
\`\`\`

\`tracking\` is a Node.js service. An autoscaler keeps its copies 60% busy, and removes empty machines. Its processor time for each event was 10 ms on every day of October, and 16 ms on every day of November. Two profiles, as shares of that time:

\`\`\`text
                              October     November
(garbage collector)                5%          41%
updateParcel                      60%          37%
JSON parsing                      20%          13%
everything else                   15%           9%
\`\`\`

One release went out in the night before 1 November, with three changes:

- a new version of the JSON library,
- one more field in each event,
- the limit for old objects went from 1,400 MB to 700 MB, and the containers from 2 GB to 1 GB, “to save memory”.

After a full collection, 640 MB are still in use, in both months. The machines run out of processor before they run out of memory: about 40% of their memory was free in October.

How do you isolate the cause? Show the sums. What do you do today, and what do you change so that you hear about it sooner next time?`,
    modelAnswer: `**First, growth or not?** Events rose by 2%, and the bill by 20%. The line that moved is \`tracking\`: $7,600 of the $8,000, or 95%.

**Price or use?** More work for each event explains it: 1.02 × 16 ÷ 10 = 1.63, and $12,000 × 1.63 is about $19,600. At the old 10 ms, November would have cost $12,240. **About $7,360 is new, and no parcel is behind it.**

**What takes the extra 6 ms?** Shares mislead here, because the total changed. \`updateParcel\` seems to have improved from 60% to 37%. So I turn the shares into milliseconds:

| For each event | October | November |
| --- | --- | --- |
| Garbage collection | 0.5 ms | 6.6 ms |
| updateParcel | 6.0 ms | 5.9 ms |
| JSON parsing | 2.0 ms | 2.1 ms |
| Everything else | 1.5 ms | 1.4 ms |

Garbage collection explains all of it. The rest of the program did not change.

**Which of the three changes?** The memory limit. What counts is the room above the live data:

- October: 1,400 − 640 = 760 MB.
- November: 700 − 640 = 60 MB, nearly 13 times less.

A full collection costs about the same each time, and now it must run about 13 times as often. 0.5 ms × 13 is 6.5 ms, which is what the profile shows.

**How the others are ruled out.** The new JSON library and the extra field would show in JSON parsing, and that moved by 0.1 ms. A leak would raise the 640 MB, and it is the same in both months. Traffic explains $240.

**Was the saving worth something?** No. The machines are full of processor work first, and 40% of their memory was free already. The change gave back memory that nobody paid for separately, and bought processor time instead.

**Today.** I set both limits back to 1,400 MB and 2 GB. It is a change of configuration, so it is quick and safe. Each day of waiting costs about $245. One copy first: within the hour it should need about 10 ms for each event. Then all of them, and I check that the number of machines falls.

**Could a middle value work?** 1,000 MB leaves 360 MB of room. Collection would cost about 0.5 × 760 ÷ 360 = 1.1 ms for each event. That is a real price for memory that is free here, so I keep 1,400.

**Next time.**

- A number to watch: **processor time for each event**, compared between releases, with an alert at 10% more.
- The share of garbage collection as a second graph, with a warning at 10%.
- A change of a memory limit is tested under real load, on one copy, like a change of code.
- Three changes in one release made this harder than necessary. Settings go out alone.`,
    rubric: [
      {
        id: 'growth',
        criterion: 'Compares the rise with 2% more events, and finds that `tracking` explains 95%.',
        points: 1,
      },
      {
        id: 'unit',
        criterion:
          'Connects the bill with the rise from 10 to 16 ms for each event, and works out about $7,360 of extra cost.',
        points: 2,
      },
      {
        id: 'milliseconds',
        criterion:
          'Turns the shares into milliseconds, and sees that only garbage collection grew.',
        points: 2,
      },
      {
        id: 'room',
        criterion:
          'Explains the cause by the room above the live data: 760 MB before, and 60 MB now.',
        points: 2,
      },
      {
        id: 'others',
        criterion: 'Rules out the JSON changes and a leak with numbers from the prompt.',
        points: 1,
      },
      {
        id: 'today',
        criterion:
          'Puts the limit back at once, and says that the smaller containers saved nothing here.',
        points: 1,
      },
      {
        id: 'watch',
        criterion:
          'Watches processor time for each event, or the share of garbage collection, after each release.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `You run the search of a concert ticket shop. The service costs $18,000 a month, on machines that scale with load. The target is that 99% of searches finish within 300 ms. Today the p99 is 280 ms, with the processors 50% busy at the peak. A flame graph is taken at that time: 25% of the width is \`scoreEvent\`, which works out how popular each concert is, again for each search. Garbage collection takes 15%.

Finance asks for $5,000 a month within two months. The team has four ideas:

1. **Work out the scores every ten minutes** and look them up. It removes the 25%. One engineer needs two weeks, which costs $6,000. Scores can be ten minutes old.
2. **Double the memory of each process.** In a test, processor time fell by 9% of today’s total. The memory costs $700 a month more. It takes a day.
3. **Rewrite the service in a compiled language.** A prototype needed half the processor time. It takes five engineer-months, which cost $60,000.
4. **Run the machines 75% busy instead of 50%.** It saves $6,000 a month, and takes an hour. In a load test at 75%, the p99 was 420 ms.

What do you propose, and in which order? What do you tell finance? Say what each idea does to the target.`,
    modelAnswer: `**I propose ideas 2 and 1, in that order. I refuse idea 4, and I put idea 3 aside.**

| Idea | Saves a month | Cost | Effect on the target |
| --- | --- | --- | --- |
| 2. More memory | 9% of $18,000 = $1,620, less $700 = $920 | 1 day | A little better: fewer collections |
| 1. Stored scores | 25% of $18,000 = $4,500 | $6,000 once | Better: a quarter less work for each search |
| 3. Rewrite | See below | $60,000 once | Probably better, after a risky change |
| 4. Fuller machines | $6,000 | 1 hour | **Broken: 420 ms against 300** |

**Ideas 1 and 2 together save $5,420,** which is more than the $5,000. They do not overlap, since they remove different parts of the flame graph. I still check this after the first one: fewer objects from \`scoreEvent\` might also mean less garbage to collect, and then idea 2 is worth less.

**What we give up.** A concert that suddenly becomes popular appears lower in the list for up to ten minutes. That is acceptable for an order of results. It is not acceptable for “sold out”, so the number of free seats is still read live. I ask the product owner to agree to this.

**Why not idea 4?** It is the fastest money, and it takes the target away. We are at 280 of 300 ms today, so there is no room to sell. After ideas 1 and 2 the p99 should fall. Then I repeat the load test at 55% and 60%. If the p99 stays below 280 ms, some of idea 4 comes for free.

**Why not idea 3?** On today’s bill it would save $9,000, and pay back in 6.7 months. But the cheap ideas come first and make it smaller. After them, the processor part of the bill is $11,880. Half of that is $5,940, so $60,000 takes about ten months. It also arrives long after the two months. I would look at it again if searches grow three times.

**The money must really leave.** Ideas 1 and 2 free processor time. I check that the autoscaler removes machines and that its minimum allows it. I look at the bill after the first full month.

**To finance:** “You get $5,420 a month. The first $920 come this week and the rest within a month, for $6,000 of work once. There was a faster way to save $6,000. With it, more than one search in a hundred would be too slow, on the days when we sell most.”

**What would change my mind.** If the target were 500 ms, idea 4 would be the first thing I do, today. I would ask whether 300 ms was ever chosen, or only written down.`,
    rubric: [
      {
        id: 'target',
        criterion: 'Refuses or limits idea 4, because 420 ms breaks the target of 300 ms.',
        points: 2,
      },
      {
        id: 'sums',
        criterion:
          'Works out $4,500 for idea 1 and $920 for idea 2, after the extra memory, and compares the sum with $5,000.',
        points: 2,
      },
      {
        id: 'rewrite',
        criterion:
          'Judges the rewrite by its payback, and sees that the cheap ideas make its saving smaller.',
        points: 2,
      },
      {
        id: 'given-up',
        criterion:
          'Says what old scores mean for customers, and keeps facts such as free seats live.',
        points: 2,
      },
      {
        id: 'leaves',
        criterion: 'Says that machines must be removed before the saving is real, and checks it.',
        points: 1,
      },
      {
        id: 'finance',
        criterion: 'Gives finance amounts, dates and the refused risk in plain words.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
