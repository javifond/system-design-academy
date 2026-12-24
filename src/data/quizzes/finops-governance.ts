import type { Quiz } from '../schemas';

export default {
  lesson: 'finops-governance',
  q1: {
    prompt: `Three teams of an online bookshop share a Kubernetes cluster that costs $30,000 a month. The platform team chooses the size of the nodes and runs the cluster.

| Team | Reserved, as a share of the cluster | Really used |
| --- | --- | --- |
| Search | 40% | 30% |
| Orders | 30% | 8% |
| Reports | 10% | 10% |
| Nobody | 20% | |

The company wants each team to see a number that falls when that team makes the cluster cheaper. Which way of sharing the cost does this best?`,
    options: [
      {
        id: 'A',
        text: 'Give each of the three teams $10,000, since all of them depend on the same cluster.',
        correct: false,
        why: 'It is simple, and fine for a small line. Here Reports pays $10,000 for a tenth of the cluster. If Orders gives back half of what it reserved, two thirds of the gain goes to the other teams. Nobody has much reason to act.',
      },
      {
        id: 'B',
        text: 'Divide the $30,000 by the processor time and memory that each team really used.',
        correct: false,
        why: 'It sounds the fairest, and it hides the main problem. Orders used 8 of the 48 parts, so it would pay $5,000, although it blocks 30% of the cluster. If Orders reserves less, its own number does not move. A reservation costs money whether it is used or not.',
      },
      {
        id: 'C',
        text: 'Divide by what is reserved, and spread the 20% that is left over the teams in proportion.',
        correct: false,
        why: 'This is right for a unit cost, because the requests must pay for empty space too. As a reason to act it is weaker: Orders pays $11,250, of which $2,250 is space that it cannot influence. The platform team, which can, sees no number at all.',
      },
      {
        id: 'D',
        text: 'Divide by what is reserved, and put the 20% that is left on the platform team’s line.',
        correct: true,
        why: 'Search pays $12,000, Orders $9,000, Reports $3,000 and Platform $6,000. Each number belongs to somebody who can lower it: Orders by reserving less, Platform with fuller or fewer nodes. One team’s saving first appears as idle space with Platform, which then has a reason to give nodes back.',
      },
    ],
  },
  q2: {
    prompt: `A company tracks parcels for small shops. On Wednesday 9 December at 10:00, an anomaly alert arrives: “Spending on machines is $1,152 a day above normal.” It goes to a shared inbox, and you happen to read it. You open the costs of the last full day:

\`\`\`text
Cost of one day              Normal    Tue 8 Dec
Production account           $2,400       $2,460
  machines                   $1,500       $1,530
  database                     $600         $600
  everything else              $300         $330
Data science account           $250       $1,402
  machines, team=forecast      $200         $200
  machines, no tag               $0       $1,152
  storage                       $50          $50
Shared account                 $350         $350
Total                        $3,000       $4,212
\`\`\`

What else you know:

- Parcels: 400,000 on a normal day, 408,000 on Tuesday. Production had a release on Monday morning.
- The price list has not changed. The untagged machines are all of one type with a GPU, at $6 an hour each.
- The activity log says that they were started on Sunday 6 December at 18:00, by the role of the forecast team’s coding agent. Their processors and GPUs have been idle since Monday 03:00.
- The company has one budget: $100,000 for December, with an alert when actual spending reaches 100%.

How do you isolate the cause? Show the sums. What do you do now, when would the budget have told you, and what do you change?`,
    modelAnswer: `**Which line?** The day costs $1,212 more than normal. The untagged machines are $1,152 of that, or 95%.

**What about the rest?** Production rose by $60, which is 2.5%, and parcels rose by 2%. That is growth. It also clears the release on Monday: a fault in it would show in the production account, and the machines began on Sunday, before it.

**Price or use?** The price list is the same. $1,152 ÷ 24 hours ÷ $6 = **8 machines, running all day.** Normally there are none, so all of it is new use.

**Who, and since when?** The tag is missing, but the account and the activity log answer it: the forecast team’s agent, on Sunday at 18:00. The machines worked until Monday 03:00.

| | Hours | At $48 an hour |
| --- | --- | --- |
| Useful work | 9 | $432 |
| Idle, until Wednesday 10:00 | 55 | $2,640 |
| Together | 64 | $3,072 |

A stolen key could look similar. But the role is known, the machines are idle, and stolen machines are usually busy.

**Now.** I call the forecast team, name one person, and ask whether the results are saved somewhere else. Then we **stop** the machines, and do not delete them yet. That ends the $48 an hour. Network disks survive a stop, and still cost a little. Local disks are erased, so I first check whether the machines have any, and copy the results. If nobody answers within the hour, I copy what is there and stop them anyway.

**The budget** would have been silent for more than two weeks. By the end of Sunday the month stands at about $18,300. At $4,152 a day, the remaining $81,700 lasts 19.7 days, so the alert comes on about **26 December**, after some $22,000 of idle machines. The plan had room, so the plan was no help.

**What I change.**

- **An end date on every machine in this account,** set by the tool that creates it. Six hours after the last work it stops, and the owner can extend it.
- **No tag, no machine.** This rule is certain and cheap to satisfy, so here a block is right.
- **A quota** for GPU machines in the account, near the largest normal experiment.
- **The alert goes to the team that owns the account.** This one was read by luck.
- **A count of idle GPU machines,** every hour, from our own metrics. The billing alert needed until Wednesday, and $48 an hour adds up.
- I do not ask for an approval before each experiment. The experiment was fine. Only its end was missing.`,
    rubric: [
      {
        id: 'line',
        criterion:
          'Shows that the untagged machines are about 95% of the rise of one day, $1,152 of $1,212.',
        points: 2,
      },
      {
        id: 'ruled-out',
        criterion:
          'Rules out growth, the release and a new price, with the 2% more parcels or the start time.',
        points: 2,
      },
      {
        id: 'units',
        criterion: 'Turns the dollars into use: eight machines for 24 hours at $6.',
        points: 1,
      },
      {
        id: 'stop',
        criterion:
          'Finds the owner, and stops the machines in a way that can be undone, before deleting anything.',
        points: 2,
      },
      {
        id: 'budget',
        criterion:
          'Works out that the budget would have been silent until late December, because the plan still had room.',
        points: 1,
      },
      {
        id: 'prevent',
        criterion:
          'Prevents the next case with an end date, a quota or a tag rule, and sends the alert to the owner.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `You run the platform of a company that sells weather warnings through an API to farms and harbours. The target is that 99.9% of requests succeed over 30 days. A normal month costs $50,000, spread evenly over the days. In a month with many storms, customers ask far more often, and it costs $65,000.

Last month, a loop in the **test account** started machines from Friday evening until Monday morning, 60 hours later, and cost $40,000. The test account normally costs $200 a day. Finance is angry, and asks for one of these:

1. **A hard stop.** When the month reaches $60,000, no account can start new machines, and all test and production machines are switched off.
2. **An approval.** Finance approves every change to the infrastructure. That takes two days on average. The teams make 120 such changes a month, and about 15 of them add more than $500 a month.

Billing data reaches the budget tool up to 24 hours late. What do you propose instead or in addition, and how do you explain it to finance? Say what each idea does to the target.`,
    modelAnswer: `**I accept that this must not happen again, and refuse both forms of the answer.** Hard limits go into the test account. Production gets early warnings and a ceiling far above a storm.

**The hard stop hits the wrong month.** A storm month costs $65,000, about $2,170 a day. It reaches $60,000 on day 28, and production is off for the last 2.3 days, or 55 hours. The target allows 0.1% of 30 days: **43 minutes.** We would switch off the storm warnings because there is a storm. And a loop like last month’s can still burn all the room below $60,000 first.

**It would also be slow.** The loop cost $40,000 ÷ 60 = $667 an hour. Billing data can be 24 hours old, so a stop that reads the bill may act only after about $16,000.

**The approval stops the wrong things.** The loop was not a change that anybody would have shown to finance. 120 changes would wait two days each, for the sake of 15 that matter. A repair that restores the service would wait as well, which costs us the target.

**What I propose:**

1. **A quota in the test account,** for the number of machines, at twice the normal use. It works at once, because it counts machines and not dollars. The same 60 hours would have cost at most $1,000, which is $500 more than normal, instead of $40,000.
2. **An end date** for everything in the test account, and at weekends a stop for whatever nobody extended.
3. **In production, a maximum for scaling that is above the worst storm,** with an alert to the team long before. For runaway cost we count machines and requests ourselves, every few minutes. A person decides.
4. **An estimate in each pull request,** with a comment above $500. Finance is named on those 15 and can ask. Nobody waits.
5. **Two budgets.** One for the test account, and one for production that has a storm month in it: $50,000 as the plan, and $65,000 as a known exception.

**To finance:** “You asked for a promise that $40,000 cannot disappear again. For the test account you have it: the limit is now $400 a day. In production I cannot give you a hard limit, because it would switch off the warnings in a storm, which is when customers need them. You will hear from us on the same day, with a reason. You also see every planned change above $500 before it ships.”

**What it takes away.** Some large experiment will hit the quota on a bad day, and wait for somebody to raise it. In production, an unusual month can still cost more than planned.

**What would change my mind.** If the company could not pay a bill of $80,000, survival comes before the target. Then I would agree on an order in which features are switched off, with the warnings last.`,
    rubric: [
      {
        id: 'storm',
        criterion:
          'Shows that the hard stop would hit a storm month, near day 28, and compares days of outage with about 43 minutes.',
        points: 2,
      },
      {
        id: 'late',
        criterion:
          'Sees that a stop based on billing data is late, for example $667 an hour for up to 24 hours.',
        points: 1,
      },
      {
        id: 'approval',
        criterion:
          'Weighs the approval: 120 delayed changes for 15 large ones, and it would not have caught the loop.',
        points: 2,
      },
      {
        id: 'split',
        criterion:
          'Separates test from production: a hard limit where there are no customers, a warning and a person where there are.',
        points: 2,
      },
      {
        id: 'quota',
        criterion:
          'Limits units such as machines, or sets end dates, and estimates what the loop would then have cost.',
        points: 1,
      },
      {
        id: 'finance',
        criterion:
          'Tells finance in plain words what is guaranteed, what is not, and what they will see earlier.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
