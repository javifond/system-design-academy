import type { Quiz } from '../schemas';

export default {
  lesson: 'prompt-context-harness',
  q1: {
    prompt:
      'An internal assistant tells staff that customers have 30 days to return an item. The policy changed to 14 days in March. The trace shows a clear instruction, “Answer only from the policy pages supplied”, and one supplied page: the old policy, which is still in the search index. What do you change first?',
    options: [
      {
        id: 'A',
        text: 'The prompt: add “Always use the most recent policy, and never quote one that is out of date”.',
        correct: false,
        why: 'The model was given one page, with nothing to say that it had been replaced. It followed its instruction exactly. No wording can make it choose a page that it never saw.',
      },
      {
        id: 'B',
        text: 'The context: take replaced policies out of the search index, and add a test that this question retrieves the current page.',
        correct: true,
        why: 'The first wrong step is the retrieval, so the model answered correctly from a wrong fact. Removing the old page fixes this answer and every other one that would have used it. The test tells you if a replaced policy ever comes back.',
      },
      {
        id: 'C',
        text: 'The harness: add a second model that checks each answer against the supplied pages before it is sent.',
        correct: false,
        why: 'The checker would read the same old page, find that the answer matches it, and approve. A check is only as good as the evidence it is given, and this one costs a second call for each answer.',
      },
      {
        id: 'D',
        text: 'The model: move to a larger one that reasons better about dates and policies.',
        correct: false,
        why: 'A better reader of the wrong page still gives the wrong answer. The missing thing is a fact, not reasoning.',
      },
    ],
  },
  q2: {
    prompt:
      'A team’s coding agent has three recurring problems. (1) About once in 30 runs it edits a file in `migrations/`, although its 900-line instruction file says never to. (2) It keeps using an internal HTTP client that the team stopped using in May; the decision was made in a chat thread. (3) Asked to “clean up the reporting module”, it renamed exported functions and broke two other teams. For each one, name the layer that failed, say what you would look for in the trace to confirm it, and give the fix. Then say which you fix first.',
    modelAnswer: `**1. Edited migrations: the harness.** In the trace, confirm that the rule was in the window at the step where it edited the file. If it was, the model saw the rule and broke it, so more emphasis only improves the odds.

- **Fix:** deny writes to \`migrations/\` in code, and return a reason that says what to do instead, such as adding a new migration. Then delete the rule from the instruction file or shorten it to a pointer.
- **If the rule was not in the window,** for example because it was lost when a long session was summarised, there is a context problem too. The deny rule is still the right guard.

**2. Old client: the context.** In the trace, look for any file or message that names the new client. There will be none, because the decision lives in a chat that the agent cannot read. It will also show the agent opening existing code that still uses the old client, and copying it.

- **Fix:** write the decision in the repository, beside the client. Move the remaining callers, so there is no old pattern to copy.
- **Guard:** a lint rule that rejects the old import, with a message that names the new client. The error then puts the fact into the context exactly when it is needed.

**3. Renamed functions: the prompt.** The request has two fair readings, and a new colleague might have done the same. The trace shows a plan that includes the renames, with nothing in the request against it.

- **Fix:** state the scope and the limits: “Simplify the internals. Exported names and behaviour stay the same. Existing tests pass unchanged.”
- **Guard:** a check that the exported interface has not changed, because other teams depend on it.

**Order.** Migrations first: an edited migration can damage data and is hard to undo, and the deny rule takes minutes. Then the interface check, since it has already broken other teams. Then the client, which is untidy but does not break anything today.

**The instruction file.** 900 lines is a problem of its own: each rule competes for attention with the others. Move what can be enforced into code, move detail into documents beside the code, and leave a short map.`,
    rubric: [
      {
        id: 'migrations',
        criterion:
          'Places the migration edits in the harness, and blocks them in code instead of rewording the rule.',
        points: 2,
      },
      {
        id: 'client',
        criterion:
          'Places the old client in the context, because the decision is not where the agent can read it, and moves it into the repository.',
        points: 2,
      },
      {
        id: 'rename',
        criterion:
          'Places the renames in the prompt, because the request was ambiguous, and states the scope and what must not change.',
        points: 2,
      },
      {
        id: 'trace',
        criterion:
          'Names evidence in the trace for each one, such as whether the rule or fact was in the window at the wrong step.',
        points: 2,
      },
      {
        id: 'order',
        criterion:
          'Orders the fixes by the damage a repeat would do, not by how often each happens.',
        points: 1,
      },
      {
        id: 'file',
        criterion:
          'Notices that a 900-line instruction file weakens every rule in it, and shortens it.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A team of eight wants an agent to upgrade dependencies across 30 repositories every week. Ten of those repositories have almost no tests. One lead says: “Buy the best model and write a great prompt.” Another says: “Build a planner agent, a coder agent and a critic agent.” Decide what you build first. Say what each of the six parts of the harness does here, or why you leave it out, and how you will know when to add more.',
    modelAnswer: `**Neither, to begin with.** A great prompt cannot prove that an upgrade works. Three agents add cost before we know what fails. Most of this job has known steps, so I start with a **workflow**, and call a model only for the part that needs judgement.

**The first version.**

1. A script finds outdated packages, and raises one version at a time on a new branch.
2. It runs the build and the tests. If they pass, it opens a pull request. No model was needed.
3. If they fail, an agent gets the error, the package’s release notes and the affected code, and tries to repair the calls.
4. The script runs the tests again. Pass: open a pull request with the result attached. Fail three times: stop, and report what was tried.

**The six parts.**

- **Agent loop:** only in step 3, with a limit on steps, time and tokens for each repository.
- **Context:** the failing output, the release notes between the two versions, and the files that use the package. Not the whole repository.
- **Tools:** read, edit, build and test. Test output is cut down to the failures.
- **Memory:** left out at first. The pull requests are the record. If the same repair recurs across repositories, write it down in one shared note.
- **Permissions:** a sandbox, write access to its own branch only, no secrets for publishing or production, and network access only to the package registry. New packages can run code when they are installed, so this matters even when the agent behaves well.
- **Verification:** the script runs the tests, not the agent, and the agent may not change tests or pipeline settings without a flag for the reviewer.

**The ten repositories with few tests.** A green result means almost nothing there. Leave them out of the automatic path. Either add a few tests of the main behaviour first, or have a person check each upgrade. Do not let the agent write the tests and then use them as the only proof of its own change.

**When to add more.** Trace every run, and record for each repository: passed without a model, repaired, given up, and broken after merge, with the cost of each. Then let failures choose:

- Upgrades that pass and then break in production: better tests, or a critic that reads the release notes against our usage.
- Runs that lose their way on large upgrades: a planning step.
- Neither of these: add nothing. When a new model arrives, remove one part at a time and compare.

**Trade-off.** The first version gives up on the hard upgrades, and leaves a third of the repositories to people. In exchange it is cheap, it is easy to debug, and every pull request it opens carries evidence.`,
    rubric: [
      {
        id: 'simple',
        criterion:
          'Rejects both proposals with a reason, and starts with known steps in code, using a model only where judgement is needed.',
        points: 2,
      },
      {
        id: 'six',
        criterion:
          'Covers all six parts, and justifies at least one that is left out or kept minimal.',
        points: 2,
      },
      {
        id: 'verify',
        criterion:
          'Has the tests run by code outside the agent’s control, with a limit on retries and a handover to a person.',
        points: 2,
      },
      {
        id: 'untested',
        criterion:
          'Treats the ten repositories with few tests differently, because a passing run proves little there.',
        points: 2,
      },
      {
        id: 'permissions',
        criterion:
          'Limits the damage: own branch only, no production or publishing secrets, and a sandbox.',
        points: 1,
      },
      {
        id: 'grow',
        criterion: 'Adds or removes parts on measured failures and cost, not in advance.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
