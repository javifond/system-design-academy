import type { Quiz } from '../schemas';

export default {
  lesson: 'unit-economics',
  q1: {
    prompt: `A hotel booking site spends $90,000 a month on its cloud:

| Line | A month | How it is paid for |
| --- | --- | --- |
| Search service | $36,000 | Containers that scale with load; empty machines are removed |
| Database | $27,000 | One machine, already the smallest with enough memory |
| Image delivery | $9,000 | By the gigabyte |
| 14 small services | $18,000 | Containers that scale with load; empty machines are removed |

There are two weeks for one piece of work. Each option below takes the two weeks. Which one lowers the bill most?`,
    options: [
      {
        id: 'A',
        text: 'Send images in a newer format, which makes the files 80% smaller for nearly all visitors.',
        correct: false,
        why: 'It has the largest percentage, and it really leaves the bill, because delivery is paid by the gigabyte. But 80% of $9,000 is $7,200. It is a good second choice, and visitors get faster pages. For the bill, the size of the line matters as much as the percentage.',
      },
      {
        id: 'B',
        text: 'Remove a repeated calculation in the search service, which takes 25% of its processor time.',
        correct: true,
        why: '25% of $36,000 is $9,000, the most of the four. It leaves the bill, because the containers scale with load and empty machines are removed. The percentage looks modest, but the line is 40% of the total. Check afterwards that the number of machines really fell.',
      },
      {
        id: 'C',
        text: 'Rewrite the slowest database queries, which cuts the processor use of the database by 40%.',
        correct: false,
        why: '40% of $27,000 is $10,800, which looks like the winner. But the site rents one machine, and it cannot take a smaller one because of the memory. The work is freed, not saved. It buys lower latency and room to grow, and the bill stays at $27,000.',
      },
      {
        id: 'D',
        text: 'Tune the settings of the 14 small services, which lowers their processor use by 30% on average.',
        correct: false,
        why: '30% of $18,000 is $5,400, and it does leave the bill. It is the smallest of the savings that do, and it means 14 changes, 14 reviews and 14 chances of a mistake. Many small lines are rarely the place to start.',
      },
    ],
  },
  q2: {
    prompt: `A company delivers boxes of ingredients for home cooking. The bill for November arrives, and it is 24% higher than in October:

\`\`\`text
                            October     November
Orders                      500,000      510,000

Services on Kubernetes      $21,000      $21,400
Database                    $14,000      $14,000
Image delivery               $6,000       $6,100
Address lookup, supplier     $3,000      $15,300
Logs                         $4,000       $4,100
Other                        $7,000       $7,100
Total                       $55,000      $68,000
\`\`\`

The address lookup is an outside API that suggests addresses while a customer fills in the order form. It charges $2 for 1,000 lookups, in both months. The website was released on 4, 12 and 20 November. No supplier has announced anything.

How do you isolate the cause? Show the sums. What do you do today, and what do you change so that you hear about it sooner next time?`,
    modelAnswer: `**First, growth or not?** Orders rose by 2%. The cost of an order rose from $0.110 to $0.133. So this is not growth.

**Which line?** The bill rose by $13,000. Address lookup rose by $12,300, which is 95% of it. The other lines together rose by $700, about what 2% more orders would explain.

**Price or use?** The price is the same, so divide the line by it:

| | October | November |
| --- | --- | --- |
| Lookups | $3,000 ÷ $0.002 = 1.5 million | $15,300 ÷ $0.002 = 7.65 million |
| Lookups for each order | 3 | 15 |

With 2% more orders and the old behaviour, November would have cost $3,060. **About $12,200 is new use that no order explains.** Over the whole month, something asked five times as often. If it began with a release, the days after it are worse than the average: about 16 lookups for each order from 4 November, 22 from the 12th, or 36 from the 20th.

**Since when?** I open the supplier’s usage for each day, and compare it with the three releases. A step on 4, 12 or 20 November names the release. A slope would point to something else, such as a growing group of visitors. If the step falls on no release, I look for somebody outside who uses our key.

**Likely causes, and what separates them.**

- **The form asks on every key press.** There are more lookups in each session, for all customers, from the day of a release. The number fits this well: an address has some 15 to 35 characters.
- **A retry loop.** Many lookups with the same text, and errors between them.
- **A stolen key or a robot.** Lookups without a session on our site, often from a few addresses and at night.

One hour of request logs, grouped by session and by text, separates the three.

**Today.** If a release did it, I go back to the version before, or switch the suggestions off with a flag. The form still works if people type the whole address, so this is safe. At $450 to $1,100 a day more than normal, I do not wait for a perfect fix.

**The fix.** Ask only after a pause in typing, and only from the third or fourth character. Remember answers during the session. Then check the sum again: near 3 lookups for each order.

**Next time.**

- A number to watch: **lookups for each order**, with an alert above 5. It does not react to a busy day, and a bill arrives weeks too late.
- A daily limit at the supplier, if they offer one, set well above a normal day. Decide what the form does when the limit is reached.
- A test that fills in an address and counts the calls.`,
    rubric: [
      {
        id: 'unit',
        criterion:
          'Compares the rise with the 2% growth in orders, for example with the cost of an order.',
        points: 2,
      },
      {
        id: 'line',
        criterion: 'Finds that address lookup explains nearly all of the rise, with the sum.',
        points: 1,
      },
      {
        id: 'price-use',
        criterion:
          'Separates price from use, and gets from about 3 lookups for each order to about 15.',
        points: 2,
      },
      {
        id: 'since-when',
        criterion: 'Uses the daily figures and the release dates to find when it began.',
        points: 2,
      },
      {
        id: 'today',
        criterion: 'Stops the spending first, with a rollback or a flag, before the full fix.',
        points: 1,
      },
      {
        id: 'watch',
        criterion:
          'Watches a unit such as lookups for each order, or sets a limit, instead of waiting for the bill.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `You run the appointment system of a group of clinics. It costs $30,000 a month. The target is that 99.9% of requests succeed within 500 ms over 30 days. Today 99.97% do, and the p99 is 320 ms. The servers are spread over three zones and are 45% busy at the peak.

Finance asks for $6,000 a month. You have three ideas:

1. **Remove a third of the servers.** Saves $6,000 a month. It takes a day.
2. **Move appointments older than two years to slower storage.** Saves $4,000 a month. Staff open such records about 300 times a day, and would wait 2 seconds instead of 0.4. It takes two weeks.
3. **Remove repeated work in the calendar code,** then remove the servers that become free. Saves $4,500 a month. Two engineers need three weeks, which costs $18,000.

What do you propose, and what do you tell finance? Say what each idea does to the target.`,
    modelAnswer: `**I propose ideas 2 and 3, and refuse idea 1.** Together they save $8,500 a month, more than was asked, but not at once.

**Why not idea 1, the easy one?** Look at the day when a zone fails. Today, the servers of two zones take over the work of three: 45% × 3 ÷ 2 = 67.5% busy. That works. With a third fewer servers, the normal peak is 67.5%, and after losing a zone it is about 101%. Requests queue and time out. The target allows 0.1% of failures, about 43 minutes in 30 days. One bad zone at a busy hour could use up all of it. **The $6,000 is not waste. It is what we pay to survive the loss of a zone.**

Someone could decide that this protection is too dear. That is a fair discussion, but clinics should be part of it, and it should not happen by accident in a cost round.

**Idea 2.** 300 openings a day, with 1.6 seconds more each, are 8 minutes of waiting a day over all clinics. That is small, and I would ask the staff before the change. If the target covers these requests, 2 seconds breaks it for them. 300 a day may well be more than 0.1% of all requests in a small system, so I check the share first. I would give old records a target of their own and show “loading older records”, and not hide it.

**Idea 3.** $18,000 ÷ $4,500 = 4 months until it has paid for itself. It also makes requests faster. The condition is that the servers are really removed afterwards, **down to 45% busy at the peak and not further**. Otherwise it frees capacity and saves nothing.

**The order.** Idea 2 first, since it brings $4,000 in two weeks. Idea 3 starts at the same time if other people do it, and brings the rest after three.

**To finance:** “You get $8,500 a month instead of $6,000. The first $4,000 come within a month and the rest in the month after, for $18,000 of work once. We could have $6,000 tomorrow, by giving up the protection against a failed data centre. I advise against that, and here is what one such morning would cost the clinics.”

**What would change my mind.** If the servers were 25% busy instead of 45%, a third of them could go: the peak would be 37.5%, and about 56% without a zone. The sum decides, not the principle.`,
    rubric: [
      {
        id: 'zone',
        criterion:
          'Works out that with a third fewer servers the loss of one zone leaves the rest at about 100%.',
        points: 2,
      },
      {
        id: 'budget',
        criterion:
          'Connects the choice with the target, for example the 43 minutes that 99.9% allows in 30 days.',
        points: 2,
      },
      {
        id: 'payback',
        criterion: 'Works out that idea 3 pays back in four months.',
        points: 1,
      },
      {
        id: 'realised',
        criterion: 'Says that idea 3 saves money only if the free servers are removed.',
        points: 1,
      },
      {
        id: 'old-records',
        criterion:
          'Considers who waits for old records, and whether they fall under the 500 ms target.',
        points: 2,
      },
      {
        id: 'finance',
        criterion:
          'Gives finance amounts, dates and the risk that was refused, in words without jargon.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
