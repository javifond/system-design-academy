import type { Quiz } from '../schemas';

export default {
  lesson: 'ai-security-testers',
  q1: {
    prompt:
      'A travel insurer pays a team of people £24,000 a year to test its claims portal once. A supplier offers an AI agent for £1,500 a month, and shows its result: 92 of 100 public CTF tasks solved, counting the best of ten attempts at each. Last year the people found six flaws. Four of them were broken business rules, such as a claim that could be paid twice. Their next test is in ten weeks. What do you do?',
    options: [
      {
        id: 'A',
        text: 'Run the agent on staging until then, with flaws planted for it, and compare it with what the people find.',
        correct: true,
        why: 'For about £4,500 you measure the agent on your own system, against known flaws and against people. You see its misses, its false candidates and the hours that they cost you, which the supplier’s number leaves out. The price is somebody’s time to plant flaws and read results, and the decision waits ten weeks.',
      },
      {
        id: 'B',
        text: 'Replace the yearly test with the agent now. It costs £6,000 less, and it runs every night and not once a year.',
        correct: false,
        why: 'Testing every night is a real advantage, because the portal changes all year. But four of last year’s six flaws were business rules, and the result shown says nothing about those. You would give up the part that worked before you know what replaces it.',
      },
      {
        id: 'C',
        text: 'Ask the supplier for its result with one attempt at each task, on tasks that are not public, and decide from that.',
        correct: false,
        why: 'These are the right questions: the best of ten flatters, and public tasks may have been in the model’s training. The answer would be a better number about the wrong thing. It is still a contest with a hidden string, measured by the seller, and your claims rules are not in it.',
      },
      {
        id: 'D',
        text: 'Decline the offer. A result on CTF tasks proves nothing about a claims portal, and people found the rules that matter.',
        correct: false,
        why: 'The doubt is justified, and declining is cheap. But the result does show technique, and two of last year’s six flaws were not business rules. An agent may find that kind in the week in which they appear, and not up to a year later. A trial would tell you, and this option never finds out.',
      },
    ],
  },
  q2: {
    prompt: `An online pharmacy lets agents test its staging system every night. An explorer reports candidates. A validator repeats each one five times with the suspect account and five times with a permitted account, and code decides. On Monday three things changed: the explorer uses a newer model, staging has a new release of the shop, and the shared request tool keeps each answer for one hour, for the same route and account, to save requests.

\`\`\`text
                                              last week    Monday night
candidates                                           40              48
confirmed by the validator                            8              46
requests, counted by the validator                  400             480
requests of the validator, seen by the gateway      400              48
time to check one candidate                        40 s             5 s
controls that failed                                  0               0
\`\`\`

The security lead writes: “The new model is brilliant: 46 findings in one night!” An engineer tries ten of the 46 by hand, with new accounts. Two repeat.

What happened, and which numbers tell you? How do you confirm it, what else was possible, and what do you change?`,
    modelAnswer: `**The validator did not repeat anything for the suspect accounts. It read the explorer’s old answers.**

**The numbers that do not fit.** The validator counts 480 requests: 48 candidates × 5 repeats × 2 accounts. The gateway saw 48. So 432 answers never came from staging. 48 is exactly **one for each candidate**, and that says which one:

| Request | Asked before? | Reached staging |
| --- | --- | --- |
| Suspect account, 5 times | Yes, by the explorer, within the hour | 0 |
| Permitted account, first time | No | 1 |
| Permitted account, 4 more times | Yes, a moment ago | 0 |

So the cause is the store of answers in the shared tool. A single lucky answer, or one that came from a state that the explorer had made itself, was read five times and counted as five proofs. The shorter time, 5 seconds and not 40, says the same.

**Why no control failed.** The controls were real once, and they were right. They show that the route and the rule work. They cannot show that the suspect’s answer is fresh.

**How I confirm it.** I take the 46 claims and run the gate again with the store turned off, on a clean start. I expect about as many as by hand, two in ten, and 480 requests at the gateway. If 46 are confirmed again, I am wrong.

**What else was possible.**

- **The new model is better.** It may be, but it cannot explain missing requests, or eight of ten that do not repeat.
- **The new release has many flaws.** Then they would repeat by hand.
- **The engineer tried them wrongly.** Possible for one or two. The gateway’s count does not depend on the engineer.

**What I change.**

1. The validator gets a tool of its own that stores nothing.
2. Each repeat starts with new accounts and a new invented value, and the rule looks for that value. An old answer then fails by itself.
3. The gate compares its own count with the gateway’s. If they differ, nothing is confirmed that night.
4. Each night starts with one claim that is known to be false. It must be rejected.

**What I tell the lead.** “We have 46 candidates, not 46 findings. I expect about nine to be real, and I will know tomorrow.” Tickets that were already opened are marked as unproven until then.`,
    rubric: [
      {
        id: 'mismatch',
        criterion:
          'Sees that the validator counts 480 requests and the gateway only 48, so most answers did not come from staging.',
        points: 2,
      },
      {
        id: 'cause',
        criterion:
          'Names the stored answers as the cause: the validator read the explorer’s answers, so nothing was repeated.',
        points: 3,
      },
      {
        id: 'forty-eight',
        criterion:
          'Explains the 48 as the first control request of each candidate, or explains why no control failed.',
        points: 1,
      },
      {
        id: 'confirm',
        criterion:
          'Confirms by running the gate again without stored answers, and says which result would prove the idea wrong.',
        points: 2,
      },
      {
        id: 'others',
        criterion:
          'Considers the new model or the new release, and says which number speaks against it.',
        points: 1,
      },
      {
        id: 'change',
        criterion:
          'Makes each repeat fresh, and adds a check that would reveal the same fault next time.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt: `A company runs a service for school meals. Parents pay in advance, children order, and kitchens see what to cook, with allergies. Staging has invented families, but it sends real e-mails through the same supplier as production.

The director wants AI agents to test it every night, five nights a week, and to open tickets for the teams by themselves. A first trial gave 30 candidates a night, and about one in ten was real. Judging one takes a person 40 minutes. All the people together have ten hours a week for this.

Design it. Say who or what plays which role, what the tools allow, what turns a candidate into a ticket, how it fits into ten hours, what people decide, and what will still not be tested.`,
    modelAnswer: `**First, the sum.** 30 candidates × 5 nights × 40 minutes = **100 hours a week**, and we have ten. As proposed, people read a tenth of it and then stop reading. So the design is about proof, not about more searching.

**Before the first night.**

- **Staging must stop sending real e-mail.** It gets a fake mail service and its own accounts, and a network rule that refuses the real supplier. Until then no agent runs.
- **Rules as oracles.** A person from the kitchens, one from payments and an engineer write down ten rules. For example: a parent sees only their own children; an allergy that was entered always reaches the kitchen; nobody orders with money that is not there.
- **Permission.** The owner of the system signs targets, forbidden actions, hours and budget.

**Roles.**

| Role | Gets | Gives |
| --- | --- | --- |
| Planner | The ten rules, what was covered before | One small task for one rule |
| Explorer | Its task, test accounts by name | A claim: route, two accounts, the rule |
| Gate, in code | The claim only, a clean start, a permitted account | Finding, not repeated, or unproven |
| Reporter | Confirmed claims, recorded calls | One ticket for each cause |

**Tools.** The tool offers a list of routes and test accounts. It adds the host and the password itself, counts requests and money, and refuses the rest. A third of the budget is kept for the gate. Many refusals stop the night.

**From candidate to ticket.** Five of five from a clean start, and the control allowed. “Three of five” goes to a person. Agents do not open tickets on their own: a person looks at the confirmed list first and sets the severity.

**Fitting into ten hours.** About three a night are real. Five nights would be 15 × 40 minutes = 10 hours, and nothing would be left for the unproven ones. I start with **three nights**: 9 × 40 minutes = 6 hours. The other four hours go to unproven claims, to a sample of the rejected ones, and to new rules. When repairs keep up, I add a night.

**People decide** the scope, the severity and the closing. A wrong allergy is critical even if the agent calls it a display error.

**What is still not tested.**

- Rules that nobody wrote down. So a person from a kitchen and a tester spend half a day each term looking for them.
- What happens in the real kitchen after the list is printed.
- Everything outside the ten rules. The report names them, so that a quiet night is not read as “safe”.

**How I know that it works.** I plant three flaws a month and count how many are found. The gate starts each night with one true and one false claim. After a month I compare hours for each real finding with the first trial, which was 6.7 hours.

**What would change my mind.** If the gate rejects flaws that the sample shows to be real, I repair the rules before I run more nights.`,
    rubric: [
      {
        id: 'staging',
        criterion: 'Stops the real e-mails from staging before any agent runs.',
        points: 1,
      },
      {
        id: 'hours',
        criterion:
          'Works out that the plan needs about 100 hours a week, and fits the design into ten with numbers.',
        points: 2,
      },
      {
        id: 'gate',
        criterion:
          'Lets a separate step repeat each claim from a clean start, with a rule in code and a permitted account as control.',
        points: 3,
      },
      {
        id: 'tools',
        criterion:
          'Puts scope, passwords and budget into the tools, so that the tool refuses and not the model.',
        points: 2,
      },
      {
        id: 'people',
        criterion:
          'Keeps scope, severity and closing with people, and does not let agents open tickets alone.',
        points: 1,
      },
      {
        id: 'gaps',
        criterion:
          'Names what is not tested, such as unwritten rules, and measures misses with planted flaws.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
