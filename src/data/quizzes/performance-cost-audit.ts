import type { Quiz } from '../schemas';

export default {
  lesson: 'performance-cost-audit',
  q1: {
    prompt: `An audit of a parcel-tracking company looks at one line: machines for $40,000 a month, at the list price. The load is the same day and night. There are three findings:

- **Fix:** remove repeated work from the code. It needs 20% fewer machines, and takes two weeks.
- **Right-size:** remove 30% of the machines that are left. It takes two weeks.
- **Commit:** promise a fixed number of machines for one year, at 25% off. It takes an hour. Machines that you promised and no longer use must still be paid for.

One team does the work, one thing after another. Which plan gives the lowest bill from the third month on, with a forecast that is right?`,
    options: [
      {
        id: 'A',
        text: 'Fix, then right-size, then commit to the machines that remain. The forecast is $16,800 a month.',
        correct: true,
        why: '$40,000 × 0.80 × 0.70 × 0.75 = $16,800, which is 58% less. Each saving is calculated from what the one before left over, and the promise covers only machines that are still there. The price is a month without the discount. On what finally remains, that is about $5,600, once.',
      },
      {
        id: 'B',
        text: 'Commit today, since that takes an hour, then fix and right-size. The forecast is $16,800 a month.',
        correct: false,
        why: 'The sum is the same, and the bill is not. The promise covers today’s machines, so $30,000 a month is owed for a year, whatever the other two free. Quick and certain work goes first as a rule. This is the exception, because it fixes how much you buy.',
      },
      {
        id: 'C',
        text: 'Do all three, in the order that suits the team. The savings of 20%, 30% and 25% make $10,000 a month.',
        correct: false,
        why: 'That adds the percentages: 75% of $40,000. They are shares of three different amounts, so they multiply, and the best result is $16,800. The order is not a matter of taste either, because the commitment fixes the amount.',
      },
      {
        id: 'D',
        text: 'Right-size first, then commit, and fix the code later in the year. The forecast is $16,800 a month.',
        correct: false,
        why: 'After right-sizing, 70% of $40,000 is $28,000, and with the discount $21,000. That is then owed for a year. The later fix frees machines that are already promised, so it saves nothing until the promise ends. It avoids half of the mistake.',
      },
    ],
  },
  q2: {
    prompt: `A company hosts podcasts. It finished a cost audit in February, and three changes went live on 1 March. The forecast said that the bill would fall. It rose by 13%:

\`\`\`text
                                February        March
Downloads by listeners        40 million   44 million

Services                         $30,000      $30,600
Database                         $12,000      $12,000
Delivery to listeners            $20,000      $22,000
Storage, by the month            $16,000       $6,400
Storage, reading cold files           $0      $24,000
Logs                              $9,000       $4,500
Other                             $6,000       $6,000
Total                            $93,000     $105,500
\`\`\`

- The changes of 1 March: 600 of the 800 TB of recordings, all older than 90 days, moved to a cold storage class. Half of the log lines are no longer taken in. The database got a new index.
- The normal class costs $0.02 a gigabyte a month, and reading is free. The cold class costs $0.004 a gigabyte a month, and $0.02 for each gigabyte that is read.
- By day, the reading charge is under $5, except on 8 March and 22 March, both Sundays, with about $12,000 each.
- Three things read recordings: the delivery network, when it does not have a file; a job each night that makes new episodes searchable; and a loudness check of every recording, on the second and the fourth Sunday of each month. The first two have always read less than 1 TB of old files a month between them.
- The row in the audit said: “Takes away: nothing. Risk: low.”

How do you isolate the cause, and prove it? What do you do now, and was the finding wrong? What do you change in the way that you audit?`,
    modelAnswer: `**First, growth or not?** Downloads grew by 10%. That explains delivery (+$2,000) and at most the $600 in services. It does not explain a new line of $24,000.

**What did the audit really do?** I compare March with a forecast at March’s volume, and not with February:

| | Amount |
| --- | --- |
| February’s bill with March’s growth: $93,000 + $2,000 + $600 | $95,600 |
| Storage by the month: $16,000 → $6,400 | −$9,600 |
| Logs | −$4,500 |
| **What March should have cost** | **$81,500** |
| What it did cost | $105,500 |

The difference is $24,000, exactly the new line. So both savings arrived, and one new charge is larger than the two together.

**Which use is it?** $24,000 ÷ $0.02 = 1,200,000 GB = 1,200 TB. The cold class holds 600 TB. **Something read all of it, twice.** The days say the same: $12,000 is 600 TB, on 8 March and again on 22 March.

**Who reads everything on two Sundays?** The loudness check, on the second and fourth Sunday. The others are ruled out:

- **Listeners and the search job** read less than 1 TB of old files a month together, which is less than $20. They also run every day, and the charge does not.
- **The move itself** was on 1 March, and there is no peak on that day.
- **Logs and the database** are other lines. One fell as planned, and one did not move.

I confirm it with the access log for 8 March: which identity read the files?

**Now.** Stop the check for old recordings before the second Sunday in April. That is one line in a schedule, and it prevents the next $12,000. I do **not** move the files back. That would read all 600 TB once more, for $12,000, and lose the saving.

**The fix.** A recording does not change, so its loudness does not either. Check each file once, when it is uploaded, and store the result.

**Was the finding wrong?** The idea was right: $9,600 a month, which pays back the $24,000 in two and a half months. The row was wrong. “Takes away: nothing” hid that reading was no longer free, and nobody had asked who reads.

**What I change in the audit:**

- Before anything moves to a cold class, list **every reader** from the access log over a full cycle of the scheduled jobs, and add the cost of reading to the row.
- Each row has a proof with a date. Looking at this line on 9 March, and not in April, would have saved the second $12,000.
- An alert on the reading charge, for example above $50 a day.

**To finance:** “Two savings of $14,100 a month arrived. We missed a charge of $24,000 and have stopped it. April should be near $81,500 at the same number of downloads.”`,
    rubric: [
      {
        id: 'forecast',
        criterion:
          'Corrects for the 10% growth, and compares March with a forecast instead of with February.',
        points: 2,
      },
      {
        id: 'volume',
        criterion: 'Turns $24,000 into 1,200 TB, and sees that this is all 600 TB read twice.',
        points: 2,
      },
      {
        id: 'reader',
        criterion:
          'Names the loudness check from the two Sundays, and rules out listeners, the search job and the move.',
        points: 2,
      },
      {
        id: 'today',
        criterion:
          'Stops the job before the next run, and does not move the files back, because that reads them again.',
        points: 2,
      },
      {
        id: 'method',
        criterion:
          'Changes the method: list who reads the data, prove each row early, or add an alert.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `You lead the audit of an ordering system for 900 pharmacies. It costs $80,000 a month, of which $27,000 is for machines in three zones. They are 40% busy at the peak. The targets are that 99.95% of orders are accepted over four weeks, and that the p99 of the order page stays below 800 ms. Today it is 99.97%, and 740 ms.

Finance needs $15,000 less a month, within three months. You have one engineer for that time. An engineer’s day costs $600. These are the findings:

| | Finding | Saves a month | Work | What you know |
| --- | --- | --- | --- | --- |
| A | Delete unused disks and old test systems | $4,000 | 2 days | Nobody has used them for 90 days |
| B | Run the machines at 60% at the peak | $9,000 | 3 days | In a load test today, the p99 rises to 1,050 ms |
| C | Remove repeated queries from the order page | $0 | 15 days | The p99 falls to 520 ms. With B on top, it is 730 ms |
| D | Switch off the standby system in a second region | $7,000 | 1 day | After the loss of a region, recovery takes 6 hours instead of 15 minutes |
| E | One-year commitment for the machines, 20% off | 20% of what you commit | 1 hour | What you commit must be paid for a year |

What do you do, in which order, and what do you refuse? Show the amounts. What do you tell finance and the engineer on call?`,
    modelAnswer: `**I do A, C, B and E, in this order, and refuse D.** That is $16,600 a month.

| Step | Saved a month | Total |
| --- | --- | --- |
| A, in the first week | $4,000 | $4,000 |
| C, three weeks | $0 | $4,000 |
| B, after C is measured in production | $9,000 | $13,000 |
| E, on the $18,000 that remain | $3,600 | **$16,600** |

**Why C, which saves nothing?** It makes B possible. Alone, B breaks a target: 1,050 ms against 800. After C, it is 730 ms. So the 15 days of C belong to the $9,000. Together, C and B cost 18 days, or $10,800, and pay back in a little over a month. Users also get a faster page until B takes most of that back, and I say so.

**Is B safe?** At 60% in three zones, the loss of one leaves the other two at 90%. That is tight, and it was 60% before. I would test it with a zone switched off at a replayed peak. The p99 of 730 ms is also close to 800. If either test fails, I stop at 55%, or at 50%, and take a smaller saving.

**Why E last?** 20% of today’s $27,000 is $5,400, which looks better than $3,600. But then $21,600 is owed for a year, and B frees machines that are already promised. A and E alone end at $9,400. The right order ends at $16,600.

**Why not D?** Four weeks at 99.95% allow about 20 minutes of failure. Six hours are 360 minutes, 18 times as much. The loss of a region is rare, so nothing would happen for a long time, and the $7,000 would look like a good decision. But pharmacies order medicine. If somebody wants to accept six hours, that is a decision for the business and its customers, with the number on the table.

**To finance:** “$4,000 from the first month, $13,000 when the second step is done, and $16,600 from the third month. The work is 20 days, or $12,000 once. The first $4,000 is certain. The $9,000 depends on two tests, and I will know in week five. I did not take the $7,000 for the standby. Without it, a lost region means six hours without orders.”

**To the engineer on call:** “The standby stays. You see the result of the test without a zone before we remove machines, and you can stop it. Undo means adding machines again, and we time that once.”

**What would change my mind.** If C brings less than the test promises, B becomes smaller, and we miss $15,000. Then I tell finance the gap in week five. I do not fill it with D.`,
    rubric: [
      {
        id: 'enable',
        criterion:
          'Sees that B alone breaks the 800 ms target, and that C, which saves nothing, makes it possible.',
        points: 2,
      },
      {
        id: 'commit-last',
        criterion:
          'Commits last, on the $18,000 that remain, and works out $3,600 instead of $5,400.',
        points: 2,
      },
      {
        id: 'refuse',
        criterion:
          'Refuses D with a sum: 6 hours against about 20 minutes that the target allows in four weeks.',
        points: 2,
      },
      {
        id: 'total',
        criterion: 'Reaches the $15,000 with A, B and E, and gives dates or an order.',
        points: 1,
      },
      {
        id: 'zone',
        criterion: 'Checks the loss of a zone at 60%, which leaves 90%, or asks for a test of it.',
        points: 1,
      },
      {
        id: 'two-audiences',
        criterion:
          'Tells finance amounts, dates and certainty, and tells the engineer on call the test, the veto and the undo.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
