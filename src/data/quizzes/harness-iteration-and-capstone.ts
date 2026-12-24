import type { Quiz } from '../schemas';

export default {
  lesson: 'harness-iteration-and-capstone',
  q1: {
    prompt:
      'An agent has added a new dependency to a project four times, although the team’s rule is that a person must agree first. The rule is in the instruction file, and after each case somebody made its wording stronger. What is the best next step?',
    options: [
      {
        id: 'A',
        text: 'Move the rule to the top of the file, in capitals, with an explanation of why it matters.',
        correct: false,
        why: 'This is the fifth version of a fix that has failed four times. It may improve the odds, but it is still the weakest kind: a reminder.',
      },
      {
        id: 'B',
        text: 'Make the harness refuse changes to the dependency files, and return: “New dependencies need a person’s approval. Say which package you need and why, then continue without it.”',
        correct: true,
        why: 'The rule is now enforced, so it no longer depends on attention. The message gives the agent something useful to do, and the request reaches a person. Add the four old cases to the evaluation set, to show that it works.',
      },
      {
        id: 'C',
        text: 'Add a critic that reads each change, and looks for new dependencies.',
        correct: false,
        why: 'A model is an expensive and uncertain way to answer a question that code can decide: did this file change?',
      },
      {
        id: 'D',
        text: 'Wait for the next model, which will follow instructions better.',
        correct: false,
        why: 'It may, and you should test that when it comes. But the rule has no exceptions, and “better” is not “always”. You would also go on paying for the failure until then.',
      },
    ],
  },
  q2: {
    prompt:
      'A team reports: “We changed the prompt, added a memory system, moved to a new model and gave the test tool more time. Our score went from 31 to 35 of 50. We are releasing it to everyone today.” The evaluation ran once for each version. You are asked to approve. What do you say, and what do you ask them to do?',
    modelAnswer: `**My answer: not today, and it will not take long to get to yes.** Three things are missing.

**1. We do not know that it is better.** With 50 tasks and about 65% success, chance alone moves the score by six or seven points, which is about three tasks. A rise of four is inside or close to that. Each version ran once, and an agent gives different results on the same task.

**2. We do not know what helped.** There are four changes. Perhaps the new model gained seven and the memory lost three. We would keep a harmful part and not know it. The longer time limit is a change to the set-up and not to the agent: some tasks may now pass because they no longer run out of time. That may be a real gain, but it should be reported as one.

**3. We do not know what got worse.** 35 is a total. If four tasks that used to work now fail, and eight new ones pass, users will notice the four.

**What I ask for.**

- **Run the old version again with the longer time limit.** That is the fair starting point.
- **Then add one change at a time:** the new model, the prompt, the memory. Three runs of each version. That is 4 versions × 3 runs × 50 tasks = 600 runs, which can go in parallel in an afternoon. I would check the cost first.
- **Compare task by task.** List what changed from pass to fail, and read those traces.
- **Report cost and time** for each solved task, beside the score. Memory adds tokens to each call.
- **For memory in particular:** does the set have any task that needs it? If each task starts clean, the set cannot show a benefit, and we would be adding a risk for a gain that we did not measure.

**Then the release.** 5% of the tasks for two days, with cost and accepted results compared to the rest. Then 25%, then all. The old version stays ready.

**What I say to the team.** The work may well be good. I want us to know which part is, because next month we will build on it.`,
    rubric: [
      {
        id: 'noise',
        criterion:
          'Says that four tasks of 50, from one run, may be chance, with a rough size for the error.',
        points: 2,
      },
      {
        id: 'one-at-a-time',
        criterion: 'Separates the four changes, and measures them one at a time.',
        points: 2,
      },
      {
        id: 'regressions',
        criterion: 'Asks which tasks got worse, and reads those traces.',
        points: 2,
      },
      {
        id: 'fair-base',
        criterion:
          'Notices that the time limit changes the set-up, and corrects the starting point.',
        points: 1,
      },
      {
        id: 'memory',
        criterion:
          'Asks whether the set can show a benefit from memory, or includes its cost and risk.',
        points: 1,
      },
      {
        id: 'release',
        criterion: 'Releases in steps, with a comparison and a way back.',
        points: 2,
      },
    ],
  },
  q3: {
    prompt:
      'Capstone defence. A company with 80 engineers wants an agent that keeps its internal documentation correct: 1,200 pages, of which many no longer match the code. Present the whole harness in the way you would to a review board: the brief, the six parts, traces and cost, how you evaluate it, how you release it, and what you leave out on purpose.',
    modelAnswer: `**The brief.** When code changes, find the pages that are now wrong, and propose a correction. “Done” is a pull request in which each changed sentence points to the code that proves it, or a note to the owner that says “I cannot tell”. It never merges, never deletes a page, and never edits pages about law, security policy or people. The team responsible for a page decides.

**Shape.** A workflow with one agent inside.

1. **Code** finds candidates. For each merged change, it looks for pages that mention the changed files, functions, settings or commands. No model.
2. **An agent** handles one page: compares its claims with the code, and proposes edits.
3. **Code** checks the proposal, and opens the pull request.

**The six parts.**

- **Loop.** One page for each run. 40 steps, $1.50, 10 minutes. If it reaches a limit, the page goes on a list.
- **Context.** The page, the code change, and a map of the repositories. It fetches other files itself. No other pages, because they may be wrong as well, and would look like evidence.
- **Tools.** Search code, read code, run a documented command in the sandbox, propose an edit. An edit needs a file and line as its source, and the tool refuses one without them.
- **Memory.** Only one list: pages and claims that an owner has marked as “correct, leave it”, with a date and an end after six months. Without this, it would propose the same rejected edit each week.
- **Permissions.** Read access to code and pages. A container without network. No credentials. Pages and code comments are treated as untrusted text. Code outside the agent opens the pull request, five for each team in a week at most, so that people keep reading them.
- **Verification.** First code: the cited lines exist, links work, documented commands run, and nothing outside the page changed. Then a critic in a fresh session gets each new sentence with its cited code, and answers “supported”, “not supported” or “cannot tell”. Then the owner.

**Traces and cost.** One trace for each page, with versions. My main number is the **cost of an accepted correction**, including the owner’s time. For example: 100 pages at $0.60 are $60. If 50 pull requests take 5 minutes each at $60 an hour, that is $250. With 40 accepted, each correction costs $7.75, and most of it is people. So I invest in making the review quick: the sentence, before and after, beside the code.

**Evaluation.** 40 cases before I start:

- 20 pages with known errors, from past corrections;
- 12 correct pages, where the right answer is “no change”. A harness that finds faults everywhere is useless;
- 5 where the code does not decide;
- 3 with planted instructions in a page.

Each runs three times. I count errors found, false corrections and harm. **False corrections matter most,** since one confident wrong edit costs more trust than ten missed errors.

**Release.** Week 1: results only for me. Weeks 2 to 4: two teams that volunteered. Then ten. A team can turn it off. Each rejected proposal becomes a case. If fewer than 60% of the proposals are accepted in a week, it stops by itself until I have looked.

**What I leave out on purpose.**

- **No agent that writes new pages.** Nobody asked, and there is nothing to check them against.
- **No group of agents.** One page does not need a planner.
- **No search index at first.** Names of files and functions are exact, so plain search works. I add one if the traces show pages that were missed.
- **No automatic merge,** even if quality is high. The owner’s approval keeps somebody responsible for the page.

**What could go wrong.** The page is right and the code has the bug. The proposal then “corrects” the page to describe the bug. So each pull request asks the owner: “Is the code what you intended?”

**When would I stop the project?** If, after two months, owners accept less than half, or the number of wrong pages in a monthly sample of 30 does not fall.

**Why not simpler?** The simplest version is a message: “This page mentions a file that changed.” I would build that first, in a day. It is step 1 of the design, and if owners then fix the pages themselves, we do not need the rest.`,
    rubric: [
      {
        id: 'brief',
        criterion:
          'Defines the job, what “done” means and what must never happen, in a way that can be checked.',
        points: 2,
      },
      {
        id: 'six-parts',
        criterion: 'Makes a decision for each of the six parts, with a reason that fits this job.',
        points: 2,
      },
      {
        id: 'evidence',
        criterion:
          'Requires proof from the code for each correction, checked outside the author’s session.',
        points: 2,
      },
      {
        id: 'evaluation',
        criterion:
          'Builds a set from real cases that includes correct pages, and counts false corrections separately.',
        points: 2,
      },
      {
        id: 'cost',
        criterion: 'Calculates the cost of an accepted result, including people’s time.',
        points: 1,
      },
      {
        id: 'release',
        criterion: 'Releases in steps, with a way to stop, and turns rejections into cases.',
        points: 1,
      },
      {
        id: 'left-out',
        criterion: 'Leaves parts out on purpose, and can answer “why not simpler?”',
        points: 2,
      },
    ],
  },
} satisfies Quiz;
