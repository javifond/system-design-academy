import type { Quiz } from '../schemas';

export default {
  lesson: 'security-scanning',
  q1: {
    prompt: `A payroll service has 60 engineers, who merge 50 changes a day. Two people work on security. A new static scanner ran beside the pipeline for two weeks, on 500 changes, and somebody checked every new result:

| Group of rules | New results | Real | Harm if real |
| --- | --- | --- | --- |
| Text from outside becomes part of a query | 10 | 10 | High |
| The server fetches an address that a user gave | 40 | 12 | High |
| Weak random numbers, missing settings | 150 | 15 | Low |

What should a new result do from Monday on?`,
    options: [
      {
        id: 'A',
        text: 'All three groups stop the merge. An author who sees a false alarm writes a reason, and may then go on.',
        correct: false,
        why: 'Nothing passes unseen, and every decision is written down. But 200 of 500 changes would be stopped if each result is in another change, and 163 of the 200 wrongly. After a week, people write “false alarm” without reading, also under the ten that matter.',
      },
      {
        id: 'B',
        text: 'The first two groups stop the merge, because both can do great harm. The third goes into a monthly report.',
        correct: false,
        why: 'It is tempting to go by harm, and it would stop 22 serious flaws. But 28 of the 50 stops would be wrong, more than half. The author of a payroll change is also the wrong person to judge a fetched address. Harm says how fast somebody must look, not that a machine may decide.',
      },
      {
        id: 'C',
        text: 'No group stops a merge yet. All of them write comments on the change, until the rules are more precise.',
        correct: false,
        why: 'Comments on the change are the right place, and nobody is annoyed by a red pipeline. But the first group was right ten times out of ten, so there is nothing to wait for. Its flaws would be merged whenever somebody overlooks a comment among 200.',
      },
      {
        id: 'D',
        text: 'The first group stops the merge. The second goes to the security team the same day, the third to a list.',
        correct: true,
        why: 'Ten stops in two weeks, all of them right. The second group is about four results a day, which two people can judge, and they can still hold a change. The third costs nobody time today. The price: a flaw of the second group may be merged before somebody has looked. When its rule has improved, it moves up.',
      },
    ],
  },
  q2: {
    prompt: `An online school has 30 engineers. A static scan runs on every pull request and stops the merge if there is a **new** result, compared with a baseline. A second job scans the whole of \`main\` every night. The scanner’s version and rules have not changed since August. On 1 September somebody rewrote the comparison, “to make it simpler”. In October the team lead writes: “Not one new result in six weeks. Our training was worth it.”

\`\`\`text
                                        1 Sep   15 Sep    1 Oct   15 Oct
pull requests merged since last column      -       84       91       88
stopped because of a new result             -        0        0        0
results in the nightly scan of main       140      151      162      171
\`\`\`

This is the log of one pull request on 15 October:

\`\`\`text
10:10:02  checkout   branch feature/timetable
10:13:58  scan       172 results, written to results.sarif
10:14:01  baseline   172 results, written 15 Oct 10:14:00
10:14:05  compare    new 0, known 172, gone 0
10:14:05  gate       passed
\`\`\`

What is wrong, and which facts tell you so? How do you confirm it, what else could it have been, and what do you do now?`,
    modelAnswer: `**What does not fit.** The nightly scan grew by 31 results, and the gate saw none of them arrive. Both use the same rules on the same code. So the gate is not looking.

**The cause.** The baseline is made from the scan that it should judge. The log shows it twice:

- It was written at 10:14:00, two seconds after this scan ended, inside the same run.
- It has 172 results. \`main\` had 171 last night. A baseline from \`main\` would have 171, and the comparison would say “new 1”.

The job compares the scan with itself. It can never find anything new, and it is green for ever.

**How I confirm it.**

1. I read the change of 1 September, and look for the step that writes the baseline.
2. I open a pull request with a harmless, known flaw. The gate should stop it. I expect “new 0”.
3. I compare the results of this branch with those of last night’s \`main\`. That gives me the 172nd result.

**What else it could have been.**

| Idea | Why it is unlikely |
| --- | --- |
| New rules made the old code look worse | Version and rules have not changed since August |
| The scan of the pull request reads fewer files | It found 172 results, as many as the whole of \`main\` and one more |
| Two pull requests are harmless alone and a flaw together | It happens, but not 31 times. And it does not explain the time in the log |
| Better code, thanks to the training | Then the nightly number would not grow |

**What I do now.**

- **Today:** the baseline comes from the last scan of \`main\`, and the job may only read it. If it is missing or was written by the same run, the job fails.
- **This pull request** waits until somebody has read its one new result.
- **The results since 1 September** are at least 31. Some may have been fixed while others came in, so I compare the two nightly files and do not subtract. We sort them by harm. The authors remember their changes, which helps.
- **For good:** a pull request with a planted flaw runs every week and must be stopped.

**What I tell the team lead.** “The zero comes from our job, not from our code. At least 31 results came in since September. Nobody has read them yet, so I do not know how many are real. You will have the list tomorrow.”`,
    rubric: [
      {
        id: 'mismatch',
        criterion:
          'Sees that the nightly scan grew by 31 while the gate reported nothing new, so the gate is not looking.',
        points: 2,
      },
      {
        id: 'cause',
        criterion:
          'Names the cause: the baseline is written by the same run, so the scan is compared with itself.',
        points: 3,
      },
      {
        id: 'evidence',
        criterion: 'Uses the time of the baseline, or its 172 results against 171 on main.',
        points: 1,
      },
      {
        id: 'confirm',
        criterion:
          'Confirms it with a planted flaw in a pull request, or by reading the change of 1 September.',
        points: 2,
      },
      {
        id: 'others',
        criterion:
          'Rules out at least one other cause with a fact, such as rules that had not changed.',
        points: 1,
      },
      {
        id: 'repair',
        criterion:
          'Repairs the comparison, sorts what came in since September, and does not call the 31 results flaws.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A ferry company sells tickets through an API with 180 routes, written in TypeScript. There are three roles: passenger, harbour agent and administrator. 35 engineers release every Thursday. You want to buy a dynamic scanner, and two products are left. The supplier of X shows a score of 78 in the OWASP Benchmark, the supplier of Y one of 64. Each gives you a trial of ten working days.

- Staging is shared with the testers during the day. At night, from 22:00 to 06:00, it is free.
- Staging can take 20 requests a second from a scanner.
- Both products send about 1,500 requests to each route, for each role.
- A session ends after 60 minutes.
- You have one engineer for half of her time.

Design the trial. What do you ask for before it starts, what do you put in, what do you measure, and how do you decide? How will the winner run afterwards?`,
    modelAnswer: `**The scores do not decide it.** The Benchmark is a test application in Java or Python, simpler than most real ones. The scores say nothing about our API, our sign-in or our three roles. I would ask each supplier how the score was reached, and leave it there.

**Before the start.** Written permission from the owner of staging, a list of allowed hosts, invented data, a way to reset it, and a stop that the night shift knows. I also ask the suppliers where requests and answers are stored.

**The sum for one night.**

- One role: 180 × 1,500 = 270,000 requests. At 20 a second that is 13,500 seconds, or 3.75 hours.
- Three roles: 11.25 hours. A night has eight.
- So one scan of everything takes two nights: two roles in 7.5 hours, and the third in the next night.
- Each role needs a session almost four times as long as ours lasts. **Signing in again by itself is a condition,** not a bonus.

**What I put in.** Twelve harmless flaws of kinds that both products claim to find. Four for each role: one near the start, one late in the list, one on a route that no page links to, one that needs a valid number first. Beside them, twelve routes that look suspicious and are correct. Somebody who does not run the trial keeps the list. Two flaws in our business rules go in as well, only to show colleagues that no product finds them.

**What I measure,** for both, on the same build:

| Measure | From where |
| --- | --- |
| Routes reached while signed in, for each role | Our gateway’s log, not the product’s report |
| Planted flaws found, and which were missed | The hidden list |
| Alarms on the twelve correct routes | The hidden list |
| Hours to set it up, and minutes to sort one result | The engineer’s notes |
| Same result in a second run? | Comparing the two runs |

**How I decide.** I write the rule down first. A product is out if it reaches fewer than 95% of the routes that a role may use, or cannot renew its session. Among the others, the one with fewer hours for each real flaw wins. Nine of twelve against eight of twelve is no difference, so then I look at which ones were missed. If both fail, I buy neither.

**Afterwards.**

- Every night one role, in turn, so each role is scanned every third night.
- Before Thursday’s release, the changed routes with all roles. Ten routes are 45,000 requests, about 38 minutes.
- Results go to the team of the route, compared with a baseline. No nightly result stops a merge. A serious one stops the release.
- Three planted flaws stay in, one for each role. If one is not reported, the night counts as failed.

**What stays open.** Whether an agent may see another harbour’s bookings. That is a test of our own, and I would not let the purchase delay it.`,
    rubric: [
      {
        id: 'score',
        criterion:
          'Does not decide by the Benchmark score, because it says little about this API, its sign-in and its roles.',
        points: 1,
      },
      {
        id: 'time',
        criterion:
          'Calculates that all roles take about 11 hours and do not fit into one night, and plans for it.',
        points: 2,
      },
      {
        id: 'session',
        criterion:
          'Sees that a session of 60 minutes is shorter than the scan, and measures what was reached while signed in.',
        points: 2,
      },
      {
        id: 'planted',
        criterion:
          'Plants harmless flaws in different places and for each role, together with correct routes that look suspicious.',
        points: 2,
      },
      {
        id: 'rule',
        criterion:
          'Fixes the rule for the decision before the trial, and counts people’s hours, not only flaws.',
        points: 2,
      },
      {
        id: 'afterwards',
        criterion:
          'Has permission before the start, and says how the winner runs and what it may stop.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
