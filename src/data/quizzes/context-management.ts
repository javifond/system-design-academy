import type { Quiz } from '../schemas';

export default {
  lesson: 'context-management',
  q1: {
    prompt:
      'A coding agent works well for an hour, then gets slower and starts to repeat itself. The trace shows a window that is 85% full. Of that, 70% is output from old searches and file reads that were used long ago. What do you do first?',
    options: [
      {
        id: 'A',
        text: 'Move to a model with a window five times larger, so the run never gets near the limit.',
        correct: false,
        why: 'The old output stays, costs money at each step, and keeps competing for attention. Recall falls as the window fills, so you would get the same problem later, at a higher price.',
      },
      {
        id: 'B',
        text: 'Compact the whole conversation into a summary and continue from it.',
        correct: false,
        why: 'It frees room, but it also rewrites the decisions, limits and recent work, which are the parts worth keeping word for word. Try the method that loses less before this one.',
      },
      {
        id: 'C',
        text: 'Add “Focus on the current step and ignore old output” to the instructions.',
        correct: false,
        why: 'The tokens are still there, and still cost money and attention. You cannot instruct a full window to be empty.',
      },
      {
        id: 'D',
        text: 'Clear the old search and file results, leaving a note of what each one was, and keep the conversation as it is.',
        correct: true,
        why: 'It removes most of the volume and almost none of the meaning. The agent has already used those results, and with the path or query in the note it can fetch one again.',
      },
    ],
  },
  q2: {
    prompt:
      'A team’s agent answers questions about its own product. The system prompt begins with the current date and time, then the customer’s name, then 9,000 tokens of rules, then 40 tool definitions that are loaded from a set in no fixed order. Before each answer, the harness adds the 30 best-matching help articles. Costs are ten times the estimate, and answers often mix up two versions of the same feature. Explain both problems, and redesign the prompt.',
    modelAnswer: `**The cost: nothing is ever cached.** A cache hit needs an exact match from the first token. Here the first line is a time that changes on every call, so everything after it is new. Even without the time, the customer’s name differs between customers, and the order of the tools changes from one call to the next. So 9,000 tokens of rules and 40 tool definitions are paid for in full at each step.

**The mixed versions: too many similar articles.** Thirty articles are loaded for each question. Several describe the same feature in different versions. Text that is related but wrong is the most harmful kind of extra context, because it looks like an answer. The right article may also sit in the middle of a long input, where models use it least well.

**The new order, from most stable to least:**

1. Tool definitions, sorted by name. Always the same list for this type of session.
2. The rules, with no variables inside them.
3. ---- the cache can cover everything above for all customers ----
4. Customer details: name, plan and product version.
5. The conversation.
6. The newest question and its articles, with today’s date if the question needs it.

**Retrieval.**

- **Filter before ranking.** We know the customer’s version, so exclude articles for other versions. This is a rule in code, not a hint to the model.
- **Load three to five,** each with its title, version and date.
- **Give a search tool** for the rest, so the agent can look again if they do not answer the question.
- Remove or mark replaced articles in the index.

**The rules.** 9,000 tokens is a lot. Move what applies to one topic into articles that are fetched, and keep what every answer needs.

**How I would check it.** Record the cached share of input for each call: it should go from almost nothing to most of the prefix. Build a set of 30 real questions, including some where the versions differ, and measure correct answers before and after. Change one thing at a time, so that I know what helped.

**What I accept.** Fewer articles means that the right one is sometimes missing from the first load. The search tool covers that, at the price of an extra step.`,
    rubric: [
      {
        id: 'cache',
        criterion:
          'Explains that the changing first line breaks the match for everything after it, and also finds the unordered tools.',
        points: 2,
      },
      {
        id: 'order',
        criterion:
          'Orders the prompt from most stable to least, with the time and customer details late.',
        points: 2,
      },
      {
        id: 'distractors',
        criterion:
          'Links the mixed versions to loading many similar articles, not to a weak model or prompt.',
        points: 2,
      },
      {
        id: 'filter',
        criterion: 'Filters by the customer’s version in code, and loads far fewer articles.',
        points: 2,
      },
      {
        id: 'on-demand',
        criterion: 'Gives the agent a way to fetch more when the first load is not enough.',
        points: 1,
      },
      {
        id: 'measure',
        criterion: 'Measures both the cached share and answer quality, before and after.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'Design context management for an agent that investigates production incidents. It can search logs (often 100,000 lines), read dashboards, read code across 20 services, and must finish with a report that names the cause and the evidence. An investigation can take four hours. The window is 200,000 tokens. Give the budget, what is loaded and what is fetched, how you make room, and how you make sure that evidence survives.',
    modelAnswer: `**Principle.** The conversation is a workbench, not a record. The record is a case file on disk.

**Budget for 200,000 tokens.**

- Instructions and tools: 15,000, fixed.
- Incident summary and case file: 10,000, always present.
- Reserve for the reply and for compaction: 25,000.
- Working space: 150,000. Clear at 60%, compact at 75%.

**Loaded at the start.** The alert, the time window, a one-line description of each of the 20 services with its owner and repository path, recent deploys, and the report template. The deploys are loaded because a recent change is a common cause and the list is short.

**Fetched on demand.** Logs, dashboards and code. The log tool never returns 100,000 lines. It returns counts by type and time, a few examples of each, and the query for more. It says when it has cut something. Dashboards come back as numbers with the time of any change, not as images of every panel.

**The case file.** The agent updates it after each finding:

- **Timeline:** events with exact times.
- **Hypotheses:** each one open, supported or ruled out, and why.
- **Evidence:** the claim, the exact query or file and line, and a short extract.
- **Next steps.**

Evidence holds a reference and an extract, so that anyone can run the query again. That is what makes it safe to clear the raw output.

**Making room.** First, capped tool results. Second, clear old log and code reads, which is safe because the case file has their references. Third, compact, and load the case file again straight afterwards. The summary may lose the conversation; it cannot lose the findings.

**Subagents.** For wide searches: “Did any of these 20 services change its error rate between 14:00 and 14:20? Return the service, the time, the numbers and the query.” Several can run at once, since they only read. One agent keeps the hypotheses, because they must fit together.

**Protecting the evidence.**

- Store log extracts with the case. Logs may expire before the review.
- The report is written from the case file. Every claim must point to an entry, and a check rejects a report with a claim that has none.
- A fresh session, which has not seen the investigation, reads the report and runs the cited queries again.

**Trust.** Logs contain text from users, so treat it as data. The agent has read access only, and a strange line in a log cannot make it change anything.

**Trade-off.** Writing the case file costs tokens and steps all the way through. In return, a four-hour investigation survives compaction, a crash or a change of shift, and the report can be checked.`,
    rubric: [
      {
        id: 'budget',
        criterion:
          'Gives a budget with a fixed part, a reserve for the reply and a threshold below the limit.',
        points: 2,
      },
      {
        id: 'load-fetch',
        criterion:
          'Loads a small map of services and recent changes, and fetches logs and code on demand.',
        points: 2,
      },
      {
        id: 'tool-output',
        criterion:
          'Makes the log tool return summaries and samples, and say when it has cut the output.',
        points: 2,
      },
      {
        id: 'case-file',
        criterion:
          'Keeps findings and evidence outside the conversation, with references that can be run again.',
        points: 2,
      },
      {
        id: 'room',
        criterion: 'Clears before compacting, and loads the case file again after compaction.',
        points: 1,
      },
      {
        id: 'subagents',
        criterion:
          'Uses subagents for wide reading only, with a clear question and expected evidence.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
