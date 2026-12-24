import type { Quiz } from '../schemas';

export default {
  lesson: 'ai-and-gpu-cost',
  q1: {
    prompt: `A legal publisher lets a model summarise 100,000 court decisions a month. Editors read the summaries on the next working day. One call costs $0.03:

| Part of the call | Tokens | Price for a million | Cost |
| --- | --- | --- | --- |
| Instructions, the same for all | 2,000 | $2.00 | $0.004 |
| The decision | 8,000 | $2.00 | $0.016 |
| The summary | 1,000 | $10.00 | $0.010 |

A cache read costs $0.10 for a million tokens. A batch halves all prices. A small model costs a twentieth of this one. There is time for one change now. Which one lowers the monthly cost most?`,
    options: [
      {
        id: 'A',
        text: 'Cache the instructions, so that nearly every call reads them at a twentieth of the price.',
        correct: false,
        why: 'The discount on the cached part is 95%, but that part is only $0.004 of $0.03. The saving is at most $0.0038 a call, or $380 a month. A cache is worth most when the shared start is a large share of the call. Here the decision itself is the long part, and it is different each time.',
      },
      {
        id: 'B',
        text: 'Send the day’s decisions as a batch each evening, and collect the summaries by morning.',
        correct: true,
        why: 'Nobody waits for a summary on the same day, so the delay costs the editors little. Half of $0.03 is $0.015 a call, or $1,500 a month, the most of the four. The quality is the same, because the model is the same. The team still needs a plan for a batch that is not finished in time.',
      },
      {
        id: 'C',
        text: 'Use the small model, let the present one check each summary, and redo the 30% that fail.',
        correct: false,
        why: 'The small model costs only $0.0015. But the check has to read the decision and the summary with the present model: 9,000 tokens are $0.018. Redoing 30% adds $0.009. Together that is $0.0285 a call, so the saving is $150 a month, before you count the poor summaries that the check lets through.',
      },
      {
        id: 'D',
        text: 'Ask for summaries of half the length, since output is the dearest kind of token here.',
        correct: false,
        why: 'Output does have the highest price, and shorter summaries would also be ready sooner. Half of $0.010 is $0.005 a call, or $500 a month. That is a good second step. But it changes what the editors get, so they have to agree, and it saves a third of what the batch saves.',
      },
    ],
  },
  q2: {
    prompt: `A site for holiday homes lets a model answer guests’ questions about a house. A small model writes each answer. A check then judges it. If the check rejects the answer, a strong model writes a new one. The bill for November:

\`\`\`text
                                     October     November
Questions answered                 1,000,000    1,040,000

Small model, every question           $2,000       $2,080
Check, every question                 $1,000       $1,040
Strong model, after a rejection       $4,800      $18,720
Nightly summaries, in a batch         $3,000       $3,050
Search index                          $1,200       $1,210
Total                                $12,000      $26,100
\`\`\`

The strong model costs $0.04 for each question, in both months. Questions are spread evenly over the 30 days of November. The share that was passed on to the strong model:

\`\`\`text
October            12%
1 to 5 November    12%
6 to 13 November   51.5%
14 to 20 November  51.7%
21 to 30 November  51.6%
\`\`\`

Three things changed. On 6 November, the check got new instructions: it now also asks whether the answer is “complete and warm in tone”. On 14 November, the supplier released a new version of the small model, and the site switched to it. On 21 November, the site opened in Spanish, and 5% of the questions since then are in Spanish.

A support agent has read 200 rejected answers from last week. 150 of them were correct and useful.

How do you isolate the cause? Show the sums. What do you do today, and what do you change so that you hear about it sooner?`,
    modelAnswer: `**First, growth or not?** Questions rose by 4%. The cost of 1,000 questions rose from $12.00 to $25.10. This is not growth.

**Which line?** The bill rose by $14,100. The strong model rose by $13,920, which is 99% of it. The other lines together rose by $180.

**Price or use?** The price is the same, $0.04, so I divide:

| | October | November |
| --- | --- | --- |
| Questions passed on | $4,800 ÷ $0.04 = 120,000 | $18,720 ÷ $0.04 = 468,000 |
| Share of all questions | 12% | 45% |

At 12%, November would have cost $4,992 on this line. **About $13,700 comes from the higher share that is passed on.**

**Since when?** The share jumped on 6 November, from 12% to 51.5%, and has stayed there. That is the day when the check got new instructions.

**The other two candidates.**

- **The new small model** came on 14 November. The share did not move on that day.
- **Spanish** came on 21 November, 15 days after the jump. It is also too small. 5% of about 34,700 questions a day, for ten days, are 17,300 questions. If every one of them were passed on, that would be $693.

**Is the check right to reject more?** Mostly not. 150 of 200 rejected answers were good, so three in four calls to the strong model bought nothing. The other 50 matter: a quarter of the rejections were justified.

**Today.** I put the old instructions of the check back. Each day at the higher share costs 34,700 × (51.6% − 12%) × $0.04 = about $550. Guests also get faster answers, because fewer of them wait for two models. I do not switch routing off: sending everything to the strong model would cost $41,600 a month.

**The fix.** Correctness and tone are two questions, and only the first one should trigger a second answer. Tone belongs in the instructions of the small model. I test the next version of the check on a few hundred answers that people have judged, and measure both errors: good answers that it rejects, and poor answers that it passes.

**Next time.**

- An alert on the **share passed on**, for example above 18% for a day. It would have rung on 6 November.
- The version of the check, of each model and of each prompt is recorded with every call.
- A change to the check goes through the same test as a change of model, with its cost for 1,000 questions beside its quality.`,
    rubric: [
      {
        id: 'unit',
        criterion:
          'Compares the rise with the 4% growth in questions, for example with the cost of 1,000 questions.',
        points: 1,
      },
      {
        id: 'line',
        criterion:
          'Finds the strong model as the line, and works out that the share passed on went from 12% to 45%.',
        points: 2,
      },
      {
        id: 'date',
        criterion: 'Connects the jump on 6 November with the new instructions of the check.',
        points: 2,
      },
      {
        id: 'others',
        criterion:
          'Rules out the new small model and Spanish by date, and Spanish also by its size.',
        points: 2,
      },
      {
        id: 'false-rejections',
        criterion:
          'Uses the 150 of 200 to say that the check rejects good answers, and does not ignore the other 50.',
        points: 1,
      },
      {
        id: 'today-and-later',
        criterion:
          'Puts the old check back first, then tests a new one, and sets an alert on the share passed on.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt: `A telephone company runs its own model for customer support on 12 GPU servers. Each costs $12 an hour, and all of them run all month (730 hours). The target: for 95% of answers, the first word appears within 1 second, and the text then flows at 20 tokens a second or more.

At the daily peak, 480 answers are being written at once. Between 22:00 and 06:00 there are never more than 60. A server needs six minutes to start. A load test of one server shows:

| Answers at once | First word, 95% within | Tokens a second for each answer |
| --- | --- | --- |
| 40 | 0.7 s | 31 |
| 64 | 0.9 s | 23 |
| 96 | 3.5 s | 16 |

There is also a version of the model with 4-bit weights. With it, one server handles 96 answers at once within the target. On 300 real questions from last month, support staff accepted 94% of the answers of the present model and 91% of the 4-bit version. There are 240,000 answers a month. A rejected answer goes to a person, which costs $4.

Finance asks for $30,000 a month. What do you propose, and what do you tell finance? Say what each option does to the target.`,
    modelAnswer: `**I propose to fill the servers up to the load that still meets the target, and to switch most of them off at night. That saves about $45,400 a month. I do not take the 4-bit version yet.**

**Today.** 12 servers × 730 hours × $12 = $105,120 a month. At the peak, each server writes 40 answers. The load test allows 64.

**How many do we need?** 480 ÷ 64 = 7.5, so 8 servers. One more, so that the target survives the loss of a server: **9 servers.** With all nine running, each has about 53 answers. With eight, each has 60. Both are below 64. Three servers fewer save 3 × 730 × $12 = **$26,280.**

**Why not 96 at once?** Five servers would be enough, and it would save $61,320. But the first word takes 3.5 seconds, and the text flows at 16 tokens a second. That breaks both halves of the target. With no spare server, one failure makes it much worse.

**The nights.** 60 answers fit on one server, just below its limit, so two are enough with one as a spare. Between 22:00 and 05:30, seven servers fewer are 7 × 228 hours × $12 = **about $19,200** a month. They start again on a timetable at 05:30, because six minutes are too long to wait for a real queue. I also keep a rule that adds servers when requests wait.

**The 4-bit version.** 480 ÷ 96 = 5, plus one spare: 6 servers, which saves $52,560 before the nights. But 3 points fewer accepted answers are 7,200 a month, and at $4 each that is $28,800 for people. What is left is $23,760, which is less than the $26,280 from filling the servers. It also makes 7,200 customers wait for a person.

And the test is small. With 300 questions, a difference of 3 points could be chance, in either direction. I would repeat it with more questions, look at which ones fail, and perhaps use the 4-bit version for the simple topics. It is an experiment, and not part of the promise.

**To finance:** “You get about $45,400 a month instead of $30,000, and customers keep the speed that we promised. $26,300 come in the next weeks, when we give back three servers. The rest comes when the night timetable has worked for two weeks. We have less room for a sudden peak than before: today we could take 768 answers at once, and with nine servers 576. A model that needs half the servers exists. At the moment its mistakes would cost more in staff than it saves.”

**What would change my mind.** If people cost $1 for each rejected answer, or the difference were half a point, the 4-bit version would win clearly. If a campaign is planned that raises the peak above 576, I keep more servers until it is over.`,
    rubric: [
      {
        id: 'capacity',
        criterion:
          'Uses the row of the load test that meets the target (64), and gets to 8 servers and a spare.',
        points: 2,
      },
      {
        id: 'refuse-full',
        criterion:
          'Refuses 96 at once, because it breaks the first word and the speed of the text.',
        points: 1,
      },
      {
        id: 'nights',
        criterion:
          'Sees that few servers are needed at night, and plans for the six minutes that a start takes.',
        points: 2,
      },
      {
        id: 'quality-cost',
        criterion:
          'Prices the lower acceptance of the 4-bit version (about $28,800) against what it saves.',
        points: 2,
      },
      {
        id: 'test-size',
        criterion: 'Says that 300 questions are few for a difference of 3 points.',
        points: 1,
      },
      {
        id: 'finance',
        criterion:
          'Gives finance the amounts, the order and what is given up, in words without jargon.',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
