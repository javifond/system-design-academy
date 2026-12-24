import type { Quiz } from '../schemas';

export default {
  lesson: 'ci-pipelines',
  q1: {
    prompt:
      'A team waits 26 minutes for its pipeline. These jobs start together: lint (3 minutes), types (4), unit tests (6) and a build (5). When the build is ready, the browser tests run on one machine for 21 minutes, of which 3 are start-up. They catch a real fault about once a week. The team wants an answer in about ten minutes, and may spend at most half as much machine time again. What do you change first?',
    options: [
      {
        id: 'A',
        text: 'Cache the results of lint and types, and split the unit tests over three machines, so that all the quick checks answer within two minutes.',
        correct: false,
        why: 'An early answer to a typing mistake is pleasant, and it is cheap to build. But none of these jobs is on the longest path. That is the build and then the browser tests, 5 + 21, so the team still waits 26 minutes.',
      },
      {
        id: 'B',
        text: 'Move the browser tests to a run every night, and let the pull request wait only for the unit tests, which are the next longest job.',
        correct: false,
        why: 'It brings the wait down to 6 minutes, and it is right for tests that seldom find anything. These find a fault every week. It would now be on main until the next morning, mixed with a whole day of other changes.',
      },
      {
        id: 'C',
        text: 'Run only the browser tests that belong to the folders in the change, and keep the complete set for the hours before a release.',
        correct: false,
        why: 'The average wait falls, and for unit tests of separate packages this works well. A browser test passes through the whole system, so a list of folders for each one is mostly a guess. What it misses is found late, just before a release.',
      },
      {
        id: 'D',
        text: 'Split the browser tests over six machines, let each start from the finished build, and leave the other four jobs as they are.',
        correct: true,
        why: 'It works on the longest path: 5 + 3 + 18 ÷ 6 = 11 minutes. Machine time goes from 39 to 54 minutes, 38% more, because every machine pays the start-up. It needs tests that do not share data, and files of similar length.',
      },
    ],
  },
  q2: {
    prompt: `A team protects its main branch on GitHub. In the settings, one check is required: \`test\`. This is the workflow:

\`\`\`yaml
name: ci
on:
  pull_request:
    paths: ['src/**', 'package.json']

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/setup@v3
      - run: pnpm run build

  test:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/setup@v3
      - run: pnpm test
\`\`\`

This happened on Tuesday:

\`\`\`text
09:10  #811 opened, changes docs/setup.md
11:40  #811 still open: "test - Expected, waiting
       for status to be reported"
11:45  an administrator merges #811
14:02  #815 opened, changes src/price.ts
14:05  #815 build: failed, test: skipped
14:09  #815 merged by its author, who is not
       an administrator
14:20  #816 opened, changes src/cart.ts
14:23  #816 build: failed, in src/price.ts
14:31  #817 build: failed, in src/price.ts
\`\`\`

Explain why #811 could not be merged and #815 could. What do you do first at 14:31? Then give the lasting fix, and say what it does not cover.`,
    modelAnswer: `**Why #811 was stuck.** The workflow has a filter on paths, and \`docs/setup.md\` matches none of them. So the whole workflow never started, and nobody reported a result for \`test\`. A required check without a result stays pending, and that blocks the merge. No amount of waiting helps.

**Why #815 went in.** Here the workflow did start. \`build\` failed, and \`test\` needs \`build\`, so \`test\` was skipped. GitHub treats a skipped job as a success. \`test\` is the only required check, so the gate was open. The failed \`build\` was visible, but nobody had made it required.

So the same word, skipped, blocks in one case and lets through in the other: a skipped **workflow** reports nothing, a skipped **job** reports success.

**First action, 14:31.** Revert #815. Main does not build, and every pull request is tested together with main, so #816 and #817 are red without a fault of their own. Reverting needs no diagnosis. Tell the team not to merge anything until main is green. Then update the branches of #816 and #817 from main, which starts a new run. “Re-run” is not enough: it tests the same old merge commit, with the broken file in it. The author repairs \`price.ts\` in a new pull request.

**The lasting fix.**

1. Add a last job that always runs, and make it the only required check:

\`\`\`yaml
  gate:
    if: \${{ always() }}
    needs: [build, test]
    runs-on: ubuntu-latest
    steps:
      - if: >-
          \${{ contains(needs.*.result, 'failure')
          || contains(needs.*.result, 'cancelled')
          || contains(needs.*.result, 'skipped') }}
        run: exit 1
\`\`\`

2. Remove \`paths\` from the trigger, so that the workflow always starts and always reports. The filter had another hole: a change to the lockfile alone does not match it either. If a change to the documentation should be quick, decide that inside the workflow, in a job that the gate knows about.
3. Apply the rules to administrators too. The merge of #811 was harmless, but it taught everybody that the gate has a side door.

Requiring \`build\` as well as \`test\` would also have stopped #815. But the list in the settings then has to follow every new job, and somebody will forget.

**What this does not cover.** Two changes that are green alone can still break main together, because each was tested with the main of its own moment. For that, require an up-to-date branch, or use a merge queue and add \`merge_group\` to the triggers. And the gate only repeats what the tests say: a fault that no test looks for still passes.`,
    rubric: [
      {
        id: 'pending',
        criterion:
          'Explains that the path filter skipped the whole workflow in #811, so the required check never reported and stayed pending.',
        points: 2,
      },
      {
        id: 'skipped',
        criterion:
          'Explains that `test` was skipped in #815 because `build` failed, and that a skipped job counts as success.',
        points: 2,
      },
      {
        id: 'revert',
        criterion:
          'Reverts #815 first, and sees that #816 and #817 fail only because main is broken.',
        points: 2,
      },
      {
        id: 'gate',
        criterion:
          'Adds one required job that always runs and fails unless every other job succeeded.',
        points: 2,
      },
      {
        id: 'filter',
        criterion:
          'Removes the path filter from the required workflow, or moves the decision inside it.',
        points: 1,
      },
      {
        id: 'limits',
        criterion:
          'Names something that the fix does not cover, such as two green changes that break together.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A railway company sells tickets. Its 70 engineers share one repository with 30 packages. In a working day of 10 hours they merge 110 pull requests, and each one causes 3 runs of the pipeline. A run takes 22 minutes: 2 of start-up and 20 for the longest job, the integration tests. It uses 60 machine minutes. The company owns 40 machines, and at busy hours a job waits 15 minutes for a free one. Branches do not have to be up to date. Main was red six times last month, for 45 minutes each time: four times because two green changes did not fit together, and twice because an administrator merged a red one. About 2% of runs fail without a real fault. Coding agents open half of the pull requests. What do you change, in which order, what must pass before a merge, and how do you know that it worked?',
    modelAnswer: `**What the numbers say.** The machines can give 40 × 600 = 24,000 minutes a day. The runs need 330 × 60 = 19,800. That is 83% on average, so at busy hours there must be a queue. An engineer waits up to 37 minutes, 15 of them for nothing.

Two tempting answers fail on arithmetic:

- **Require an up-to-date branch.** At 22 minutes for each run, one after another, only 27 merges fit into a day. They need 110.
- **Switch on a merge queue today.** It adds 110 × 60 = 6,600 minutes, which makes 26,400. That is more than the machines have.

So I make room first, and add the gate afterwards.

**The order.**

1. **Week 1: close the side door, and cancel old runs.** The rules apply to administrators too. That removes the cause of two of the six red days, and costs nothing. A new push cancels the run before it. Agents push often, so this helps at once. I do not count on a number until I have measured it.
2. **Weeks 2 and 3: test only what a change affects, on pull requests.** With 30 packages, I expect the average run to fall to about 30 machine minutes. That is an estimate, and I would check it on last week’s changes before I build it. A change to the lockfile or to shared settings runs everything.
3. **Week 4: split the integration tests over 4 machines.** 2 + 20 ÷ 4 = 7 minutes. It costs three more start-ups, 6 minutes in each run.
4. **Week 5: the merge queue, with the complete set of tests.** It catches the four cases of changes that do not fit together, and it is the net below step 2.

**Does it fit now?** Pull requests: 330 × 36 = 11,880. Queue: 110 × 66 = 7,260. Together 19,140, or 80% of the machines, before any saving from cancelled runs. That is still too close at busy hours, so I would rent hosted machines for the peak and not buy more of our own.

**Before a merge** one required job must be green. It always runs, and fails if any other job failed, was cancelled or was skipped. In the queue it stands for the complete set of tests.

**The 2%.** In a queue, 110 runs a day at 2% means about two innocent changes thrown out every day, and each time those behind them start again. So a test that fails without a cause leaves the gate the same day, with an owner and a date. I do not hide it with an automatic second try.

**When main is red anyway,** we revert first. Six times 45 minutes is 4.5 hours a month in which 70 people cannot trust a result. With a revert that goes through a pipeline of 7 minutes, I expect less than 15 minutes each time.

**How I know that it worked.**

- Time from a push to an answer, including the wait for a machine: from up to 37 minutes to under 10, for nine runs out of ten.
- Minutes of red main in a month: from 270 to under 30.
- Faults that the complete run finds and the short run missed. Each one is a missing dependency, which we add. If there are many, step 2 was a mistake.
- The size of a pull request. If it grows, the pipeline or the review is still too slow.

**The trade-off.** I accept that a pull request can be green and then fail in the queue, because its first run was not complete. The author hears of it some minutes later. In return, everybody gets a quick answer, and main is always tested as a whole.`,
    rubric: [
      {
        id: 'capacity',
        criterion:
          'Works out that the machines are nearly full already, about 83%, and that a queue on top would not fit.',
        points: 2,
      },
      {
        id: 'serial',
        criterion:
          'Shows that requiring up-to-date branches allows only about 27 merges a day, far below 110.',
        points: 1,
      },
      {
        id: 'room',
        criterion:
          'Makes room first, by cancelling old runs and testing only what a change affects.',
        points: 2,
      },
      {
        id: 'path',
        criterion:
          'Splits the integration tests, because they are the longest job, and counts the extra start-up.',
        points: 1,
      },
      {
        id: 'queue',
        criterion:
          'Uses a merge queue with the complete tests for changes that do not fit together, and sees what the 2% does to it.',
        points: 2,
      },
      {
        id: 'gate',
        criterion:
          'Requires one job that cannot pass by being skipped, applies it to administrators, and reverts first when main is red.',
        points: 1,
      },
      {
        id: 'measure',
        criterion:
          'Measures from the push to the answer, with the wait for a machine, and the minutes in which main is red.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
