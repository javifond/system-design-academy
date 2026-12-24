import type { Quiz } from '../schemas';

export default {
  lesson: 'compute-and-autoscaling',
  q1: {
    prompt: `An online travel guide runs 40 nodes on demand, day and night. All services run on them, each with a fixed number of copies.

| | Share of the processors on the 40 nodes |
| --- | --- |
| Requested by containers | 85% |
| Used at the daily peak | 30% |
| Used at night | 6% |

Memory is not the limit. Finance wants a lower bill this quarter, and four engineers each have a proposal. Which one do you start with?`,
    options: [
      {
        id: 'A',
        text: 'Sign a one-year plan for all 40 nodes this week, since the discount starts the same day and needs no engineering work.',
        correct: false,
        why: 'The discount is real, and it comes at once. But it is a promise to pay for 40 nodes at every hour of a year, and the table says that far fewer are needed. Every later improvement would then save nothing. It is a good last step, for a smaller number.',
      },
      {
        id: 'B',
        text: 'Set requests from measured use with a margin, let nodes that become empty go, and commit later to what remains.',
        correct: true,
        why: 'Containers reserve almost three times what they use at the peak, and reservations decide the number of nodes. Correct them first. The percentages for scaling then mean something, and a commitment can be made for the floor that is left. Keep a reserve for the loss of a zone.',
      },
      {
        id: 'C',
        text: 'Install a node autoscaler that removes underused nodes, and leave the requests unchanged, because they protect the services.',
        correct: false,
        why: 'A node autoscaler looks at requests and not at use. With 85% requested, nearly every node looks full to it, so there is little to remove. The tool is needed, but it can only collect what smaller requests set free.',
      },
      {
        id: 'D',
        text: 'Move half of the nodes to Spot behind the load balancer, because each service already runs in several copies.',
        correct: false,
        why: 'Spot could halve the price of these nodes. But nobody has checked whether the other half carries the peak alone, or which services keep state. It also buys 20 nodes more cheaply, although many of them are not needed at all. Shrink first, then decide what may vanish.',
      },
    ],
  },
  q2: {
    prompt: `A company runs an app for finding and paying for parking spaces. The bill for August arrives, 27% higher than for July. Both months have 31 days.

\`\`\`text
                              July        August
Requests served         310 million   316 million

Node-hours                   22,320        35,712
Price of a node-hour          $0.40         $0.40

Compute                      $8,928       $14,285
Database                     $6,000        $6,000
Data transfer                $2,100        $2,140
Logs                         $1,900        $1,930
Other                        $1,500        $1,500
Total                       $20,428       $25,855
\`\`\`

What you can find out in ten minutes:

- There were 30 nodes on every day of July, and 48 from 1 August on, day and night. On each node, containers can request 7.5 processors and 28 GB of memory.
- 210 copies run in both months: 84 of \`search\` and 126 of other services. The numbers of copies are fixed. In July each copy requested 1 processor and 4 GB.
- On 29 July one copy of \`search\` was killed at its limit of 4 GB while it loaded a new street map. On 31 July a coding agent proposed a fix, and it was released that evening: \`search\` now requests 10 GB.
- In August, \`search\` used 3.1 GB at the 99th percentile. The highest value was 4.3 GB, again while loading a map.
- An advertising campaign ran from 10 to 12 August.
- On 14 August somebody changed the node autoscaler, so that it waits 10 minutes longer before it removes a node.

How do you isolate the cause? Show the sums. What do you change, what do you expect to pay afterwards, and how do you hear about it sooner next time?`,
    modelAnswer: `**Growth?** Requests rose by 2%. Compute rose by $5,357, which is 60%, and that is 99% of the rise of $5,427. So one line explains the bill.

**Price or use?** A node-hour costs $0.40 in both months. The use went from 22,320 to 35,712 hours: 22,320 ÷ 744 = 30 nodes, and 35,712 ÷ 744 = 48 nodes.

**Why 18 more nodes for the same number of copies?** I compare what the copies *request* with what a node offers.

| | July | August |
| --- | --- | --- |
| Processors requested | 210 | 210 |
| Memory requested | 210 × 4 = 840 GB | 126 × 4 + 84 × 10 = 1,344 GB |
| Nodes needed for processors (7 copies each) | 30 | 30 |
| Nodes needed for memory (28 GB each) | 840 ÷ 28 = 30 | 1,344 ÷ 28 = **48** |

**That is exactly the 48.** Memory became the resource that fills first. The processors on those nodes are only 58% requested (210 of 360), and we pay for them.

**What else could it be?**

- **The campaign** ran from 10 to 12 August. The nodes rose on the 1st and never changed. The numbers of copies are fixed, so it could not add nodes at all.
- **The autoscaler setting** changed on 14 August, two weeks after the rise. Nothing comes and goes in this cluster, so there is nothing to wait for.
- **More traffic** is 2%.

**The fix.** The kill was real, so going back to 4 GB would bring it back. 10 GB was a guess. The highest use is 4.3 GB. With 15% on top, that is 4.9, so I request **5 GB**, and set the limit there too. Memory is then 126 × 4 + 84 × 5 = 924 GB, and 924 ÷ 28 = **33 nodes**. That costs 33 × 744 × $0.40 = **$9,821**, about $4,460 less than in August.

I change a few copies first, load a new map on purpose, and watch the memory. Then I check that the nodes really went away.

**Better, later:** load the map in parts, or let the copies load it one after another. If the peak goes away, 4 GB is enough again, and 3 nodes with it.

**Next time.**

- The pull request shows what a change of requests means: copies × difference. Here 84 × 6 GB = 504 GB, which is 18 nodes or about $5,400 a month. That needs one line and no tool.
- A change of requests comes with its measurement, whoever or whatever wrote it.
- An alert on the number of nodes for the same number of requests, compared with last week. It would have spoken on 1 August.`,
    rubric: [
      {
        id: 'line',
        criterion:
          'Shows that compute explains nearly all of the rise, and that 2% more requests do not.',
        points: 1,
      },
      {
        id: 'use',
        criterion: 'Separates price from use, and gets from 30 to 48 nodes.',
        points: 1,
      },
      {
        id: 'memory',
        criterion:
          'Proves with the memory sum (1,344 GB ÷ 28 GB) that the new request of `search` needs 48 nodes.',
        points: 3,
      },
      {
        id: 'ruled-out',
        criterion: 'Rules out the campaign and the autoscaler setting, by date or by mechanism.',
        points: 1,
      },
      {
        id: 'fix',
        criterion:
          'Chooses a request from measured use with a margin, about 5 GB, and does not simply go back to 4 GB.',
        points: 2,
      },
      {
        id: 'after',
        criterion: 'Works out the nodes or the cost after the fix, about 33 nodes.',
        points: 1,
      },
      {
        id: 'watch',
        criterion:
          'Catches it earlier: cost of a request change in review, or an alert on nodes compared with load.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `You run the ordering service of a food delivery company. The target is that 99.9% of orders are accepted within 800 ms over 30 days. Orders peak every evening from 18:00 to 22:00.

- The service has 36 nodes in three zones, on demand, day and night. A node costs $0.80 an hour. A month has 720 hours, so that is $20,736.
- At the evening peak, 24 nodes are enough to keep the target. During the rest of the day, 8 nodes are enough.
- A new node takes 4 minutes until it serves orders.
- Copies keep no state. Orders are in a database that is not part of this.

Finance asks for $10,000 a month. There are three ideas:

1. **Schedule.** 36 nodes from 17:00 to 22:00, and 12 at all other hours. The autoscaler can still add nodes at any time.
2. **Spot.** Keep 36 nodes at all hours, and run all of them on Spot, at 60% less. They would be of one machine type.
3. **Commitment.** A one-year plan for all 36 nodes, at 26% less.

What do you propose, in what order, and what do you tell finance? Show what each idea saves and what it does to the target.`,
    modelAnswer: `**The sums first.**

| Idea | Cost a month | Saved |
| --- | --- | --- |
| Today: 36 × 720 = 25,920 node-hours | $20,736 | |
| 1. Schedule: 36 × 150 + 12 × 570 = 12,240 node-hours | $9,792 | $10,944 |
| 2. All on Spot | $8,294 | $12,442 |
| 3. Plan for all 36 | $15,345 | $5,391 |

**I propose idea 1 now, then a small version of idea 3, and I refuse idea 2 as it stands.**

**Idea 1 keeps the reserve.** The 36 nodes at the peak are not too many: if a zone fails, 24 remain, and 24 are enough. The 12 at other hours follow the same rule: 8 remain, and 8 are enough. So the target is as safe as before, at the hours that we know. The new risk is an evening that starts early, or a schedule that fails. Nodes need 4 minutes, so I start an hour before, keep the autoscaler on requests in flight above the floor, and set an alert at 17:15 for “fewer than 36 nodes”. The hour from 17:00 costs 24 × 30 × $0.80 = $576 a month. That is the price of this safety, and it is worth it.

**Idea 2 saves most and is the wrong bet.** With one machine type there are three pools, one in each zone. If one is taken back, 24 nodes remain, and the reserve for a failed zone is already spent. If two are taken back, which can happen because the same type becomes scarce everywhere, 12 remain for a load that needs 24. The notice is 2 minutes and a new node takes 4. The target allows 43 minutes of failure in 30 days at average traffic, and fewer at the peak, and one such evening can use all of them. These are orders with a hungry person behind each.

**Idea 3 comes after idea 1.** Break-even is at 74% of the hours. After the schedule, 12 nodes run all the time, and the other 24 only for 150 of 720 hours, which is 21%. A plan for all 36 would cost $15,345, much more than the $9,792 that the schedule needs without any plan. But a plan for the 12 saves 12 × 720 × $0.80 × 26% = $1,797 more.

**Together: $9,792 − $1,797 = $7,995.** That is less than everything on Spot, and nothing can be taken back.

**The order.** The schedule this week, first on the quieter weekdays. One month of watching, including a weekend and a holiday. Then the plan for 12 nodes, or for fewer if the quiet month needs fewer.

**To finance:** “You get about $10,900 a month from next week, and about $1,800 more once we have watched it for a month and signed for a year. There is an offer that looks larger. It would mean that our supplier may remove our machines during dinner, with two minutes of warning. I do not recommend it for orders. We can use it for reports and tests.”

**What would change my mind.** If a mix of ten or more machine types were possible, and on-demand nodes alone carried 24 at the peak, I would put the other 12 on Spot for the evening. That saves 12 × 150 × $0.80 × 60% = $864 a month. It weakens the reserve, so I would test it by removing a zone on purpose first.`,
    rubric: [
      {
        id: 'sums',
        criterion:
          'Works out what the schedule saves, about $10,900, and compares the three ideas.',
        points: 2,
      },
      {
        id: 'zone',
        criterion:
          'Checks the loss of a zone: 24 of 36 at the peak and 8 of 12 at other hours are enough.',
        points: 2,
      },
      {
        id: 'spot',
        criterion:
          'Explains why one machine type on Spot endangers the target, for example with 2 minutes of notice against 4 to start.',
        points: 2,
      },
      {
        id: 'commit',
        criterion:
          'Commits after the schedule, and only to the nodes that run at all hours, using the break-even.',
        points: 2,
      },
      {
        id: 'new-risk',
        criterion:
          'Names what the schedule takes away, and protects it with a metric, an earlier start or an alert.',
        points: 1,
      },
      {
        id: 'finance',
        criterion: 'Tells finance amounts, dates and the risk that was refused, in plain words.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
