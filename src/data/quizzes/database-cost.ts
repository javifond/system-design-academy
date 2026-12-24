import type { Quiz } from '../schemas';

export default {
  lesson: 'database-cost',
  q1: {
    prompt: `A company rents out city bicycles. The processor of its one PostgreSQL server is nearly full. These are the four largest statements of a normal day, from \`pg_stat_statements\`. All of them find their rows in memory.

| Statement | Calls | Mean |
| --- | --- | --- |
| Is this bicycle free? | 9,000,000 | 2 ms |
| Stations near me | 600,000 | 15 ms |
| Save a position | 12,000,000 | 0.5 ms |
| Report for the city | 40 | 120,000 ms |

The app asks “Is this bicycle free?” once for each bicycle on the map. There is time for one change this month. Which one takes the most work off this server, and adds nothing to the bill?`,
    options: [
      {
        id: 'A',
        text: 'Ask for all bicycles on the map in one query, which removes 80% of the time of that statement.',
        correct: true,
        why: '9 million × 2 ms = 18,000 s, the largest total of the four. 80% of it is 14,400 s a day. It needs no new machine, and the map appears sooner, because the app no longer waits for one answer after another.',
      },
      {
        id: 'B',
        text: 'Build an index for the city report, by far the slowest statement, and make it 100 times as fast.',
        correct: false,
        why: 'The mean of two minutes catches the eye, but there are 40 calls. The total is 4,800 s, and the index removes 4,752 s of it, a third of what the map query brings. Every write would then pay for the new index.',
      },
      {
        id: 'C',
        text: 'Keep the answers to “Stations near me” in a cache for a minute, which serves 80% of the calls.',
        correct: false,
        why: '600,000 × 15 ms = 9,000 s, and 80% of that is 7,200 s. That is real work removed, but half of what the map query brings. The cache also needs a machine each month, and somebody who keeps it correct.',
      },
      {
        id: 'D',
        text: 'Add a read replica and send “Is this bicycle free?” to it, which moves that statement away entirely.',
        correct: false,
        why: 'It takes the most off this server: 18,000 s. But the work is moved and not removed, and it now fills a second machine that is paid for every month. The replica can also lag, and tell two people that the same bicycle is free.',
      },
    ],
  },
  q2: {
    prompt: `A company runs parcel lockers in 400 towns. Its database is Aurora PostgreSQL in the Standard plan: a primary for the app, and two replicas for reports and for customer service. I/O costs $0.20 for a million requests, and only pages that are not in memory are charged. A page is 8 KB. This is the bill:

\`\`\`text
                          October     November
Parcels                 2,000,000    2,040,000

Database machines (3)      $9,000       $9,000
Database storage           $1,200       $1,215
Database I/O               $1,400       $6,900
Database backups             $250         $262
Everything else           $31,150      $31,623
Total                     $43,000      $49,000
\`\`\`

The I/O graph shows about 230 million requests a day until 10 November, and about 1,610 million a day from 11 November on. The calendar of the team:

- **4 November:** automatic backups are kept for 14 days instead of 7.
- **11 November:** three indexes with 60 GB in total are dropped. Their counters on the primary had shown no use for two months.
- **18 November:** a new page “My parcels” is released.

From the statistics of the replicas:

\`\`\`text
                                    calls a day   pages from storage, each call
Depot report, 10 November                   110                             300
Depot report, 12 November                   110                      12,500,000
My parcels, 20 November                 900,000                              20
\`\`\`

How do you isolate the cause? Show the sums, and rule out the other candidates. What do you do today, and what do you change in the way of working?`,
    modelAnswer: `**Growth or not?** Parcels rose by 2%. The bill rose by $6,000, or 14%. Not growth.

**Which line?** Database I/O rose by $5,500, which is 92% of the rise.

**Price or use?** The price is the same. $1,400 is 7,000 million requests, and $6,900 is 34,500 million. The daily graph agrees: 10 days × 230 million + 20 days × 1,610 million = 34,500 million. With 2% growth, it would have been about $1,430.

**Since when?** There is a step on 11 November, the day when the indexes were dropped. It adds 1,380 million requests a day.

**The proof.** On the replicas, the depot report now reads 12,500,000 pages for each call instead of 300. That is 100 GB: it reads a whole table.

110 calls × 12.5 million = **1,375 million requests a day**, nearly all of the 1,380 million. At $0.20 that is $275 a day, or $5,500 for the 20 days.

So one of the three indexes was in use, on a replica. The team looked only at the primary, and each server counts only its own work.

**The other candidates.**

- **Backups for 14 days:** the backup line rose by $12.
- **“My parcels”:** 900,000 × 20 = 18 million requests a day, about $3.60. It also came a week after the step.
- **Growth:** about $30 of I/O.

**Today.**

1. Find the index that the report needs, with \`EXPLAIN\` on its query, and build that one again with \`CREATE INDEX CONCURRENTLY\`, so that writes go on.
2. Until it is ready, stop the report or run it once a day. Each call costs $2.50.
3. Do not build all three again. The other two may really be unused. Check their counters on the replicas from before the change, if somebody kept them.
4. Compare the I/O of the next day with 230 million.

I would not switch to the plan without I/O charges. It would hide the fault, and make machines and storage dearer for good.

**What did the clean-up save?** 60 GB × $0.10 = $6 a month. It cost $5,500 in 20 days. The other gain, faster writes, was real, but nobody had measured it.

**From now on.**

- Before an index is dropped: counters from **all** servers, over a full month, and the definition kept.
- After it: compare the statistics of every server the next day.
- An alert on I/O requests for each day or each parcel. A step to seven times the normal value should be known within hours, and not with the bill.`,
    rubric: [
      {
        id: 'line',
        criterion: 'Finds that database I/O is about 92% of the rise, and that growth is only 2%.',
        points: 1,
      },
      {
        id: 'use',
        criterion:
          'Turns dollars into requests: from 7,000 million to 34,500 million, with a step on 11 November.',
        points: 2,
      },
      {
        id: 'proof',
        criterion:
          'Multiplies calls by pages of the depot report, and gets about 1,375 million requests a day.',
        points: 2,
      },
      {
        id: 'replica',
        criterion:
          'Explains that the index was used on a replica, whose counters the primary does not show.',
        points: 2,
      },
      {
        id: 'others',
        criterion: 'Rules out the backups and the new page with their amounts or dates.',
        points: 1,
      },
      {
        id: 'today',
        criterion:
          'Limits the report now, and builds the needed index again without blocking writes.',
        points: 1,
      },
      {
        id: 'practice',
        criterion:
          'Checks all servers before the next index is dropped, or alerts on I/O for each day.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `You run the database of a company that sells theatre tickets. It has a primary and two read replicas, in three zones, at $5,000 a month each. If the primary fails, a replica takes over within about a minute. The target is that 99.9% of requests succeed within 400 ms over 30 days. Today 99.96% do, and the p99 is 250 ms.

At the busiest hour of a normal week, the primary is 35% busy, and each replica 30%. The reads could also run on the primary. Your rule is that no machine should pass 75%, even when another one has failed. About four times a year, a famous show goes on sale, and reads double for a day.

Finance asks for $5,000 a month. There are three ideas:

1. **Remove one replica now.** Saves $5,000 a month. It takes a day.
2. **Remove a query in a loop** from the page with the seats, which is half of all reads. **Then remove one replica.** Saves $5,000 a month. Three weeks of work, $9,000.
3. **Add a cache for seats and prices, then remove one replica.** It keeps answers for five minutes and takes 60% of the reads. The cache costs $1,200 a month, so this saves $3,800. Four weeks of work, $12,000.

What do you propose, and what do you tell finance? Work out the bad day for each idea.`,
    modelAnswer: `**I propose idea 2.** Finance gets the full $5,000 a month, about a month later than asked.

**The bad day decides.** All reads together are 2 × 30% = 60% of one machine. With one replica left, the loss of either machine puts reads and writes on the other one:

| | Reads in total | One replica, normal hour | One machine left |
| --- | --- | --- | --- |
| Idea 1 | 60% | 60% | 35% + 60% = **95%** |
| Idea 2 | 30% | 30% | 35% + 30% = **65%** |
| Idea 3, cache working | 24% | 24% | 35% + 24% = **59%** |
| Idea 3, cache empty | 60% | 60% | 35% + 60% = **95%** |

**Idea 1** breaks our rule. At 95%, requests queue, and the p99 leaves the 400 ms far behind. The target allows failures for 0.1%, about 43 minutes in 30 days. One failed machine on a Friday evening could use all of it.

**Idea 3** has the best number and the worst habit. If the cache restarts at the wrong moment, we are back at 95%. The database would then need the cache in order to live. Answers that are five minutes old also sell the same seat twice, or at least promise it twice. And it saves less.

**Idea 2** removes the work. $9,000 ÷ $5,000 is less than two months until it has paid for itself. The page also gets faster.

**The days with a famous show.** Reads double to 60%. One replica carries that on a good day, but a failure would mean 95% again. So we add a replica for those days. At $5,000 a month, a day costs about $167, four times a year. We start it the day before, because a new machine begins with an empty memory.

**What we give up.** The third machine was also the second candidate to take over. After a failure there is one machine, and nothing behind it until we have started another. The first step in our instructions becomes: start a new replica in a healthy zone.

**The order.** Release the fix. Measure the same hour for two weeks. If all reads are really near 30%, take the second replica out of use for a week, and then delete it. If they are at 45%, the bad day is 80%, and it stays until we have found more.

**To finance:** “You get $5,000 a month from the month after next, for $9,000 of work once. We could remove the machine tomorrow, and on most days nobody would notice. On the evening when another one fails, we could not sell tickets.”

**What would change my mind.** If the company were short of money this month, I would discuss idea 1 for the quiet summer weeks, with an end date and with the risk in writing.`,
    rubric: [
      {
        id: 'bad-day',
        criterion:
          'Works out that idea 1 leaves one machine at about 95% after a failure, above the limit of 75%.',
        points: 2,
      },
      {
        id: 'after-fix',
        criterion: 'Works out about 65% for idea 2, and so allows the removal after the fix.',
        points: 2,
      },
      {
        id: 'cache',
        criterion:
          'Names a risk of the cache: an empty cache brings the full load back, or old answers for seats.',
        points: 2,
      },
      {
        id: 'peak',
        criterion: 'Has a plan for the days when reads double, such as a replica for a few days.',
        points: 1,
      },
      {
        id: 'given-up',
        criterion: 'Says that one failover candidate and spare read capacity are lost.',
        points: 1,
      },
      {
        id: 'finance',
        criterion:
          'Gives finance an amount, a date, the cost of the work and the risk that was refused.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
