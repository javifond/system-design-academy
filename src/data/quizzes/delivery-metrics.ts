import type { Quiz } from '../schemas';

export default {
  lesson: 'delivery-metrics',
  q1: {
    prompt:
      'A company has twelve teams. Some run a web shop, one runs a mobile app, and two look after an old billing system that is released once a month. The new head of engineering wants delivery to improve next year, and asks how to use DORA’s metrics for that. Which plan do you support?',
    options: [
      {
        id: 'A',
        text: 'Set the values of the best group in DORA’s report as a goal for all twelve teams, and review the progress each quarter.',
        correct: false,
        why: 'The goal is clear, and the values come from real answers. But a mobile app and a billing system cannot be compared with a web shop, and DORA warns against making the metrics a goal. Teams will reach the number in the cheapest way, which is rarely by delivering better.',
      },
      {
        id: 'B',
        text: 'Give each team its own five metrics over time, and ask it to choose one bottleneck and one signal that must not get worse.',
        correct: true,
        why: 'It compares each service with its own past, keeps the five together, and puts the effort into a cause and not into a number. The cost is that the head of engineering gets twelve stories and no single figure, and must read them.',
      },
      {
        id: 'C',
        text: 'Combine the five into one score for each team, publish the scores, and let the lowest teams learn from the highest ones.',
        correct: false,
        why: 'Learning from each other is a good aim, and one score is easy to follow. But a blend hides which of the five moved, and publishing it starts a competition. The billing teams will always be last, for reasons that say nothing about their work.',
      },
      {
        id: 'D',
        text: 'Follow only change fail rate and rework rate, because speed will come by itself when the teams are no longer repairing things.',
        correct: false,
        why: 'Less repair work does free time, and instability is often ignored. But a team can bring both to zero by hardly deploying. Without lead time and frequency beside them, nobody would see that, and the billing system would look like the best in the company.',
      },
    ],
  },
  q2: {
    prompt: `A payments company has a page with one number for the board: the change fail rate. It fell from 15.0% in the second quarter to 5.0% in the third.

In July, the team added a “fast lane” for urgent changes. It skips the canary of 30 minutes. Because the number is now so good, a manager proposes to send every deployment through the fast lane from Monday. The support team is surprised: they feel that releases break things more often than in spring.

This is the query behind the page:

\`\`\`sql
SELECT date_trunc('quarter', d.live_at) AS quarter,
       round(100.0 * count(*) FILTER (WHERE d.failed)
             / count(*), 1) AS change_fail_rate
FROM deployments d
JOIN deployment_changes c ON c.deployment_id = d.id
WHERE d.service = 'payments'
GROUP BY 1
ORDER BY 1;
\`\`\`

And this is what an engineer counted by hand:

\`\`\`text
                deployments     changes inside
quarter  lane   all   failed    all   in failed
Q2       normal  40        6    120          18
Q3       normal  56        3    216           3
Q3       fast    24        9     24           9
\`\`\`

What is the real change fail rate in each quarter, and why does the page say something else? What do you do before Monday? What do you change so that this does not happen again?`,
    modelAnswer: `**The real numbers.**

- Second quarter: 6 of 40 deployments failed, 15.0%.
- Third quarter: 3 + 9 = 12 of 56 + 24 = 80 failed, **15.0%**. Nothing fell.

There are twice as many failures as before, 12 and not 6. Support is right.

**Why the page says 5.0%.** The query joins \`deployment_changes\`, so it has one row for each *change*, and \`count(*)\` counts changes. A deployment with four changes counts four times. In the third quarter that gives 12 / 240 = 5.0%. In the second it gives 18 / 120 = 15.0%, which is right only by luck: failed and good deployments both carried three changes on average. In the third quarter the failed ones carried one change each, so they almost disappear.

**What the page was hiding.** Split by lane:

- Normal lane: 3 of 56, about 5.4%. That is better than in spring.
- Fast lane: 9 of 24, 37.5%.

The fast lane is where things break. The proposal would send everything through it.

**Before Monday.**

1. Stop the proposal, and show the table by lane.
2. Put a canary back into the fast lane, even a short one with an automatic way back. Until it is there, only real emergencies use the lane, and somebody watches each one.
3. Correct the page, and tell the board that the old figure was wrong. They may have decided other things with it.

I would be careful with one conclusion. Urgent changes may be riskier in themselves, and 24 is a small number. So I say that the lane without a canary fails far more often, and not that the missing canary explains all of it. The nine failures are few enough to read one by one.

**So that it does not happen again.**

- Count deployments from \`deployments\` alone, without the join. If changes are needed, count them in a separate query.
- Test the query against a small set of rows with a known answer, including deployments with one change and with many.
- Print the counts beside the rate: “12 of 80”. An engineer who knows that there were 80 deployments would have seen 240 at once.
- Show all five metrics, by lane, and not one number. The number of failures and the rework rate would have contradicted the good news.
- Keep the definitions beside the page, with an owner, and check them against a count by hand each quarter.`,
    rubric: [
      {
        id: 'real-rate',
        criterion: 'Computes 15% for both quarters, and sees that the number of failures doubled.',
        points: 2,
      },
      {
        id: 'join',
        criterion:
          'Explains that the join counts changes instead of deployments, so that failed deployments with one change weigh little.',
        points: 2,
      },
      {
        id: 'lane',
        criterion:
          'Splits by lane, and finds that the fast lane fails far more often (9 of 24) than the normal one (3 of 56).',
        points: 2,
      },
      {
        id: 'first-action',
        criterion:
          'Stops the proposal before Monday, and limits the fast lane or gives it a canary again.',
        points: 2,
      },
      {
        id: 'lasting',
        criterion:
          'Counts deployments without the join, and tests the query with rows whose answer is known.',
        points: 1,
      },
      {
        id: 'show-counts',
        criterion:
          'Shows counts beside the rate, or several metrics together, instead of one number.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'An insurance company has 120 engineers in nine teams. A change approval board of six managers meets every Thursday, and every change needs its signature. Last year it saw 310 changes and refused 4, three of them because a form was incomplete. The changes went out in 108 deployments. 24 of these failed, and 19 more deployments were unplanned repairs that are not in the 108. The median change needs 19 days from commit to production, and 11 of those are spent waiting for the board and the release day. For six weeks around the end of the year nothing may be released. Coding agents have raised the number of changes by about 40% since the summer. The auditor requires that nobody can bring their own change to production alone. The claims service has an availability objective of 99.9% and has used up its error budget in two of the last four windows, with no consequence. Design how releases are governed from now on. What happens to the board, the auditor’s rule, the freeze and the error budget? How do you introduce it, and how do you know if it works?',
    modelAnswer: `**What the numbers say.** The board refused 4 of 310 changes, about 1.3%, and only one of them for a reason other than a form. All 24 failed deployments had its signature. 24 of 108 is a change fail rate of about 22% before the repairs are counted. With them, 24 of 127 is about 19%, and 19 of 127, about 15%, was rework. I choose the second way, because a repair is a deployment, and I write that down. So the board is not finding faults. It costs 11 of 19 days, and that wait makes releases larger: 310 changes in 108 deployments is almost three in each. With 40% more changes, about 430 a year, the queue gets worse.

**The decision.** Approval moves to where the work is done. The board stays, with another task.

**1. Three classes of change.**

- *Standard*: small, reversible, tested. One colleague approves, all checks pass, and it goes out through a canary on any working day. I expect this to be most changes.
- *Raised*: a migration, a change to how claims are calculated, or a change to access rights. A second reviewer who knows the area, and a written way back.
- *Business risk*: a new provider, or a legal deadline. This goes to the board, before the work starts and not at the end.

The class is suggested by rules in the pipeline, such as which folders were touched, and a reviewer can only raise it.

**2. The auditor’s rule.** The pipeline enforces it. The author cannot approve, new commits cancel an old approval, nobody can go round the rule, administrators included, and whoever asks an agent for a change counts as its author. For each deployment we keep the author, the reviewer, the results of the checks, the digest and the time. I show this to the auditor **before** the first team starts, with one real change as an example. If they do not accept it, I need to know now.

**3. The freeze.** 310 changes in 46 open weeks is almost seven a week, so six weeks put about 40 changes in a queue, and more this year. In place of it, for those weeks: no raised changes, and no new features for customers. Standard changes continue. If the board wants a full stop for the last days of the year, I accept a few days, and the queue then goes out in small pieces.

**4. The error budget as a policy.** At 99.9%, the budget is 0.1% of the requests in the window. When claims has used it up, that service ships only urgent repairs, security fixes and reliability work until it is back within its objective. Product and engineering sign this on a quiet day, and one named director decides in a dispute. It affects one service, not nine teams.

**How I introduce it.** Two teams first, for six weeks: one that is keen, and one that is typical. The board sees the same records as we do. Then two or three teams each month. A team joins when it has the checks and has practised going back, because without those the board would be replaced by nothing.

**How I know if it works.** All five metrics, for each service, against its own last year. I predict that the median lead time for standard changes falls from 19 days to below 8, because most of the 11 days of waiting are gone. The change fail rate must not rise above last year’s. With few deployments for each team, I look at the number of failures and read each one. If a pilot team has more than three failures in four weeks, we stop, and repair the checks before anybody else joins. None of this goes into anybody’s bonus.

**The trade-off.** We give up a moment where six managers see everything, and a feeling of safety that people value. One reviewer can miss something that a board might have asked about. I accept that, because the record shows that the board hardly ever did, and because a small change that can be undone in minutes costs less than a large one that everybody signed.`,
    rubric: [
      {
        id: 'read-board',
        criterion:
          'Uses the numbers to show that the board finds almost no faults (4 of 310, against 24 failures that it approved) and causes most of the wait.',
        points: 2,
      },
      {
        id: 'approval',
        criterion:
          'Moves approval to peer review and automatic checks, graded by risk, and gives the board coordination or business risk.',
        points: 2,
      },
      {
        id: 'duties',
        criterion:
          'Meets the auditor’s rule with enforced review and recorded evidence, closes at least one way round it, and speaks to the auditor early.',
        points: 2,
      },
      {
        id: 'freeze',
        criterion:
          'Estimates what piles up behind the freeze, and replaces it with a limit by risk, or a much shorter one.',
        points: 1,
      },
      {
        id: 'budget',
        criterion:
          'Turns the error budget into a policy agreed in advance: what stops, until when, and who decides.',
        points: 1,
      },
      {
        id: 'measure',
        criterion:
          'Introduces it in steps, reads several metrics together, and names a signal that would stop it.',
        points: 1,
      },
      {
        id: 'trade-off',
        criterion: 'Takes a position, and says what is given up.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
