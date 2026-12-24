import type { Quiz } from '../schemas';

export default {
  lesson: 'observability-and-cost',
  q1: {
    prompt:
      'An agent’s cost for each run has doubled in a month. The model, the price and the number of steps for each run are the same. Traces show that the cached share of input is still 95%. Which cause fits all of these facts best?',
    options: [
      {
        id: 'A',
        text: 'A tool now returns much larger results, so that each step carries more tokens than before.',
        correct: true,
        why: 'More text enters at each step, is written to the cache once, and is then read again at every later step. The share of cached tokens stays high while the total grows. Check the size of tool results, before and after.',
      },
      {
        id: 'B',
        text: 'Something at the start of the prompt changes on every call.',
        correct: false,
        why: 'That would break the cache, and the cached share would fall to almost nothing. Here it is still 95%.',
      },
      {
        id: 'C',
        text: 'The agent goes round in circles more often.',
        correct: false,
        why: 'Circles add steps, and the number of steps has not changed.',
      },
      {
        id: 'D',
        text: 'More people are using the agent.',
        correct: false,
        why: 'That raises the total bill, not the cost for each run.',
      },
    ],
  },
  q2: {
    prompt:
      'A team compares two models for its support agent on 200 tasks. Model S: $0.20 for each run, 70% of tasks solved. Model L: $0.90 for each run, 85% solved. When the agent fails, a person handles the task, which costs $8. A manager wants S, “because it is four and a half times cheaper”. Calculate, recommend, and say what else you would want to know.',
    modelAnswer: `**The sum for 200 tasks.** Every task is run by the agent, and each failure goes to a person.

- **Model S:** runs 200 × $0.20 = $40. Failures: 30% of 200 = 60, × $8 = $480. Total **$520**, or $2.60 for each task.
- **Model L:** runs 200 × $0.90 = $180. Failures: 15% of 200 = 30, × $8 = $240. Total **$420**, or $2.10 for each task.

**L is cheaper by $100 for each 200 tasks,** about 19%, although each run costs 4.5 times more. The model’s price is a small part of the cost. The people who handle failures are the large part.

**Where would the answer change?** L costs $0.70 more for each run and avoids 15% of the failures. That is worth it when 0.15 × the cost of a person is more than $0.70, so when handling a failure costs more than about $4.67. Below that, S wins.

**A third option.** Use S first, and L only when a check shows that S failed.

- Runs: 200 × $0.20 + 60 × $0.90 = $94.
- If L solves half of the 60, 30 remain for people: $240.
- Total $334, the cheapest of the three.

It depends on two things that I would have to measure: whether we can tell that S failed, and how many of those L can solve. Tasks that S fails are harder than average, so I assume half and not 85%.

**What else I want to know.**

1. **What is a “failure”?** Does the agent know that it failed, or does the customer find out? A wrong answer that is believed can cost far more than $8.
2. **Is the difference real?** On 200 tasks, 70% against 85% is large enough to trust. If it had been 82% against 85%, I would want more tasks.
3. **Are the 200 like real work?** The same mix of easy and hard, and of languages.
4. **The spread.** Does L have a few runs that cost $10?
5. **Waiting time.** Customers may leave if L takes a minute longer.

**Recommendation.** Take L now, and test the combination next. Report the cost of a solved task each week, not the price of a run.`,
    rubric: [
      {
        id: 'sum',
        criterion:
          'Calculates both totals, including the failures, and finds that L is cheaper: $420 against $520.',
        points: 2,
      },
      {
        id: 'why',
        criterion: 'Explains that handling failures costs more than the model.',
        points: 2,
      },
      {
        id: 'break-even',
        criterion: 'Says when the answer would change, with a number or a clear condition.',
        points: 2,
      },
      {
        id: 'cascade',
        criterion: 'Considers using the small model first, and says what this depends on.',
        points: 1,
      },
      {
        id: 'silent',
        criterion: 'Asks about failures that nobody notices.',
        points: 2,
      },
      {
        id: 'validity',
        criterion: 'Questions the sample: its size, its mix or the spread of costs.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'You take over a coding agent that 150 engineers use. There is one monthly invoice, $60,000 and rising, and no other data. Leadership asks two questions: “What do we get for this?” and “Can it cost half?” Plan the first six weeks: what you measure, how you answer both questions, and what you change in which order.',
    modelAnswer: `**First, a rough sense of size.** $60,000 for 150 people is $400 each a month. If each works with it 20 days, that is $20 a day. For comparison, Anthropic reports about $13 as an average for its own coding agent across companies. So we are high, but not absurd. I would not promise “half” before I know why.

**Week 1: make it visible.**

- One trace for each run, with a span for each model call and tool.
- On each run: team, repository, type of task, versions, why it stopped, and the four kinds of token.
- A daily limit at the provider, a little above the present use. It stops an accident while I learn.
- No full prompts by default. I tell the engineers what is recorded, and that it is not for judging people.

**Week 2: where does it go?** I expect that a small number of runs cost most of the money. I look at:

- the 20 most expensive runs, read one by one;
- the cached share for each version;
- the size of results for each tool;
- runs that ended without a result.

**Question 1: “What do we get?”** Tokens and lines of code do not answer this. I connect runs to what happened: was the change merged, was it changed again within two weeks, and how long did review take? Then cost for each merged change, for each type of task. I also ask 20 engineers, but I do not rely on their impression of time saved, since people judge that badly. For a few types of task, I compare similar work with and without the agent.

The answer will probably be uneven: very good value for tests and upgrades, poor for large redesigns. That is more useful than one average.

**Question 2: “Can it cost half?”** Weeks 3 to 6, one change at a time, each with 5% of the runs first:

1. **Stop waste:** limits on steps and cost, and a stop when there is no progress. No loss of quality.
2. **Cache:** a fixed order, nothing variable at the start, an alert on the cached share.
3. **Tool output:** cap it, and return failures only.
4. **Smaller model** for search and summaries, tested on 50 of our own past tasks.
5. **Nightly jobs** in batches, at half price.

After each step I compare cost for each merged change and the share of changes merged. If the second falls, I go back.

**What I tell leadership in week 6.** “We now spend X for each merged change, down from Y. This part was waste, and it is gone. These types of task pay for themselves; these two do not, and I suggest that we stop them. Half is possible, or not, for this reason.” I also say that if the agent becomes more useful, the total may go up, and that this can be good news, provided that the cost for each merged change falls.

**Trade-off.** Limits will annoy some engineers. So there is a way to ask for more on a task, and the requests show me where the limit is wrong.`,
    rubric: [
      {
        id: 'visibility',
        criterion:
          'Starts with traces and labels, including the kinds of token and the versions, before changing anything.',
        points: 2,
      },
      {
        id: 'value',
        criterion:
          'Answers the value question with outcomes such as merged changes, not with tokens or lines.',
        points: 2,
      },
      {
        id: 'distribution',
        criterion: 'Looks at the most expensive runs and at types of task, not only at averages.',
        points: 1,
      },
      {
        id: 'order',
        criterion:
          'Orders the savings so that those without risk to quality come first, and tests the others.',
        points: 2,
      },
      {
        id: 'quality',
        criterion: 'Checks that quality holds after each change, and can go back.',
        points: 2,
      },
      {
        id: 'honest',
        criterion:
          'Does not promise half in advance, and explains total cost against cost for each result.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
