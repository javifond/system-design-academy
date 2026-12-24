import type { Quiz } from '../schemas';

export default {
  lesson: 'storage-and-retention',
  q1: {
    prompt: `A company that prints photo books keeps 180 TB in S3 Standard, and pays $0.022 for each gigabyte a month. Moving to S3 Glacier Instant Retrieval costs $0.02 for 1,000 objects. There, a gigabyte costs $0.004 a month and $0.03 each time it is read, with a minimum of 90 days.

| Data | Size | What is known |
| --- | --- | --- |
| Previews | 60 TB | 400 million files of 150 KB, hardly ever read |
| Print files | 40 TB | Files of 200 MB. Half of the volume is read each month |
| Old versions | 30 TB | Older than 60 days. Nobody has asked for one in two years |
| Backups | 50 TB | Files of 10 GB. Each one is deleted after 14 days |

The team can make one change this month. Which one lowers the bill most over the first 12 months, with all fees included?`,
    options: [
      {
        id: 'A',
        text: 'Move the previews to Glacier Instant Retrieval, because hardly anybody reads them.',
        correct: false,
        why: 'This has the largest saving each month: 60,000 GB × $0.018 = $1,080. But 400 million files cost $8,000 to move, so the first year brings $12,960 − $8,000 = $4,960. It pays back after 7.4 months, and in the second year it would be ahead. It is a good next step, if the previews are kept that long.',
      },
      {
        id: 'B',
        text: 'Move the print files to Glacier Instant Retrieval, because they are large and few.',
        correct: false,
        why: 'The move itself costs almost nothing, since there are only 200,000 files. Reading is the problem. Keeping them becomes $720 cheaper a month, and reading 20 TB costs $600. About $120 a month is left, or $1,440 in a year. Large files are only half of the condition. The other half is that they are seldom read.',
      },
      {
        id: 'C',
        text: 'Let a rule expire the old versions, after the owner has agreed to the list.',
        correct: true,
        why: '30,000 GB × $0.022 = $660 a month, and $7,920 in the first year. There is no fee to move and none to read, so all of it is saved from the first month. The price is of another kind: this is the only option that cannot be undone. That is why the list and the owner’s yes come first.',
      },
      {
        id: 'D',
        text: 'Move the backups to Glacier Instant Retrieval, because they are large and rarely read.',
        correct: false,
        why: 'Large and rarely read is right, but they do not live long enough. In Standard, a gigabyte of backup costs 14 days: about $0.010. In the cheaper class it pays for 90 days: $0.012. The bill would rise by almost $190 a month. The minimum time matters more than the price for each month.',
      },
    ],
  },
  q2: {
    prompt: `A parcel company takes a photo at each door, as proof of delivery. Each photo has about 150 KB and is deleted after 18 months. The cloud bill for November is 70% higher than in October:

\`\`\`text
                              October     November
Parcels delivered          60,000,000   60,000,000

Services                      $14,200      $14,350
Database                       $6,100       $6,100
S3 storage                     $3,614         $819
S3 requests and retrieval        $324      $21,938
Other                          $2,762       $2,793
Total                         $27,000      $46,000
\`\`\`

What you know:

- On 31 October a change was merged: a lifecycle rule moves photos to S3 Glacier Instant Retrieval when they are 30 days old. The description says: “Cuts our storage by 77%.”
- S3 counts 60 million uploads and about 60 million downloads in both months. In November, 1 million of the downloads were photos older than 30 days.
- Prices for 1,000 requests: upload or copy $0.005; download $0.0004, or $0.01 in Glacier Instant Retrieval; lifecycle move to it $0.02.
- Prices for a gigabyte: S3 Standard $0.023 a month up to 50 TB, then $0.022; Glacier Instant Retrieval $0.004 a month, with a minimum of 90 days, and $0.03 for each gigabyte read.

The finance team asks whether the company will now pay $46,000 every month, and a manager wants the rule undone today. How do you isolate the cause? Show the sums. What do you do today, what do you tell finance, and what should have happened in the pull request?`,
    modelAnswer: `**Growth or not?** No. The number of parcels is the same.

**Which line?** The bill rose by $19,000. S3 requests and retrieval rose by $21,614, and storage fell by $2,795. The rest rose by $181. So one line explains it, and one part of S3 paid for another.

**What inside that line?** I take each kind of request at its price:

| Candidate | The sum for November | Dollars |
| --- | --- | --- |
| Uploads | 60 million × $0.005 ÷ 1,000 | $300 |
| Normal downloads | 59 million × $0.0004 ÷ 1,000 | $24 |
| Downloads of old photos | 1 million × $0.01 ÷ 1,000, and 150 GB × $0.03 | $15 |
| **Lifecycle moves** | **1,080 million × $0.02 ÷ 1,000** | **$21,600** |

The 1,080 million are photos of 17 months, 1,020 million, that were older than 30 days when the rule began, and 60 million that became 30 days old during November. **Apart from rounding, the four add up to the $21,938 on the bill.** A client in a loop is ruled out, because the downloads did not change. Retrieval is ruled out, because it is $4.50.

To confirm it, I look at the usage for each day: nearly all of the moves must be on the first days of the month, and since then about 2 million a day.

**Will it stay?** No. $20,400 was for the old photos, and is paid once. From December, 60 million photos a month cost $1,200 to move:

- Before: $3,614 + $324 = $3,938 a month.
- From now on: $819 + $338 + $1,200 = $2,357 a month.
- Saving: **$1,581 a month.** The first fee comes back after about 13 months.

So the promise of 77% was true for storage alone. With requests included it is about 40%.

**Undo it? No.** The money for the move is spent, and undoing does not bring it back. There is no lifecycle rule that goes back to Standard, so we would copy: 1,020 million copies for $5,100, 153 TB of retrieval for $4,590, and the rest of the 90 days, about $1,200. That is another $10,900 or so, in order to pay more each month.

**Is the rule right for new photos?** Yes. Moving one costs $0.00002. It then stays for 17 months, and saves 0.00015 GB × $0.018 = $0.0000027 in each: $0.000046. For old photos with less than 7.4 months left, it was wrong. They will be deleted before they have paid for their move.

**Today.** I leave the rule on, check that the daily number of moves has fallen, and look for other buckets with the same change.

**To finance:** “November contains a one-off fee of $20,400. December will be about $1,600 below October. We did not announce the fee, and we should have.”

**In the pull request:** the number of objects, the sum of the fee, the payback, and the retention period. With them, we would have started the rule with newer photos only, and left the oldest to be deleted. An alert on the daily cost of S3 would have told us on 2 November instead of in December.`,
    rubric: [
      {
        id: 'line',
        criterion:
          'Rules out growth, and finds that S3 requests explain the rise while storage fell.',
        points: 1,
      },
      {
        id: 'moves',
        criterion:
          'Works out about 1,080 million lifecycle moves × $0.02 for 1,000 = $21,600, or divides the line by the price to get there.',
        points: 2,
      },
      {
        id: 'ruled-out',
        criterion: 'Rules out uploads, downloads and retrieval with a sum or with the counts.',
        points: 1,
      },
      {
        id: 'one-off',
        criterion:
          'Separates the one-off part, about $20,400, from the $1,200 that comes back every month.',
        points: 2,
      },
      {
        id: 'payback',
        criterion: 'Works out the real monthly saving, and a payback of about a year.',
        points: 1,
      },
      {
        id: 'keep',
        criterion:
          'Does not undo the rule, because the fee is spent and going back costs money again.',
        points: 2,
      },
      {
        id: 'review',
        criterion:
          'Asks for the number of objects and the fee in the pull request, or for an alert on daily cost.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `Your company records telephone calls for the customer service departments of insurers. It keeps 500 TB: 100 million recordings of 5 MB. 20 TB of it are from the last 30 days. S3 Standard costs $11,050 a month ($0.023 for the first 50 TB, then $0.022).

The target: 99% of the recordings that a supervisor opens start to play within 2 seconds, measured over 30 days. Today 99.8% do. Supervisors open 60,000 recordings a month. 2,400 of these are older than 30 days, and 15 are older than two years. 300 TB are older than two years.

The contracts say that recordings are kept for at least one year. Nobody knows why the older ones are still there.

Finance asks for $8,000 a month. There are three ideas:

1. **Everything older than 30 days goes to S3 Glacier Deep Archive.** $0.00099 for a gigabyte a month, $0.05 to move 1,000 files. A recording can be played after 9 to 48 hours.
2. **The same recordings go to S3 Glacier Instant Retrieval.** $0.004 for a gigabyte a month, $0.02 to move 1,000 files, $0.03 to read a gigabyte. They play at once. The minimum time is 90 days.
3. **Everything older than two years is deleted.**

What do you propose, in which order, and what do you tell finance?`,
    modelAnswer: `**I propose idea 2 now, and idea 3 as soon as somebody with the right to decide says yes. I refuse idea 1.**

**What each one saves alone:**

| Idea | Storage afterwards | Saves a month | Fee, once |
| --- | --- | --- | --- |
| 1. Deep Archive | 20 TB × $23 + 480 TB × $0.99 = $935 | $10,115 | 96 million files: $4,800 |
| 2. Instant Retrieval | 20 TB × $23 + 480 TB × $4 = $2,380 | $8,670 | $1,920 |
| 3. Delete | 200 TB in Standard = $4,450 | $6,600 | None |

**Why not idea 1?** 2,400 of 60,000 openings are 4%. They would wait for hours, so at most 96% start within 2 seconds. The target is 99%. It would be broken on the first day, and for the calls that matter most, because somebody who opens an old recording often has a complaint on the desk. Compared with idea 2, the extra saving is $1,445 a month. That is the price of the target, and it is low.

**Idea 2** brings what finance asked for. Reading 2,400 recordings is 12 GB, or $0.36. The fee comes back in about a week. The recordings still play at once, but I would measure the time to start on a sample before moving everything. The class is designed for 99.9% availability and Standard for 99.99%, and both are well above our 99%.

**Idea 3 is not first of all a saving.** After idea 2, it brings only 300 TB × $4 = $1,200 more. The stronger reason is that these are people’s voices, talking about claims. If nobody can say why we keep them, we probably should not. But the insurers may have reasons that we do not know, and deleting cannot be undone. So I ask the person responsible for data protection, and the customers, with a date for the answer. The 15 openings a month show me whom to ask first.

**Why not wait for that answer before moving?** Moving the 60 million oldest files costs $1,200, and it may be for nothing. Waiting costs 300 TB × $18 = $5,400 for each month. So I move now. If the yes comes within 90 days, we pay for the rest of the 90 days, at most $3,600. I accept that.

**The order:** a sample of one customer in the first week, then the rule for all. The question about the old recordings goes out on the same day. After a yes: list, hide, wait 30 days, expire.

**To finance:** “You get about $8,700 a month from next month, for a fee of $1,900. Another $1,200 may follow in spring, if our customers agree to delete old recordings. We could have had $1,400 more by making supervisors wait until the next day. I advise against that.”

**What would change my mind.** If supervisors say that a recording older than a year may come the next day, these recordings get a target of their own, and Deep Archive is right for them. That is a decision about the product, and not one for a cost round.`,
    rubric: [
      {
        id: 'target',
        criterion:
          'Works out that 4% of openings are older recordings, so idea 1 breaks the target of 99%.',
        points: 2,
      },
      {
        id: 'savings',
        criterion: 'Works out about $8,700 a month for idea 2, with its fee of about $1,900.',
        points: 2,
      },
      {
        id: 'margin',
        criterion:
          'Compares ideas 1 and 2 by the difference, about $1,400 a month, and not by the whole saving.',
        points: 1,
      },
      {
        id: 'overlap',
        criterion:
          'Sees that the savings overlap: after idea 2, deleting saves $1,200 and not $6,600.',
        points: 2,
      },
      {
        id: 'owner',
        criterion:
          'Treats deleting as a decision for an owner, with the contracts and personal data in mind, and not only as a saving.',
        points: 2,
      },
      {
        id: 'finance',
        criterion: 'Gives finance amounts, dates and the option that was refused, in plain words.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
