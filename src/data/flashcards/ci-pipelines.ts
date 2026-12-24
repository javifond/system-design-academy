import type { Flashcard } from '../schemas';

const lesson = 'ci-pipelines';

export default [
  {
    id: 'd3-meaning',
    lesson,
    front: 'What does continuous integration ask of people, beyond a server that runs tests?',
    back: 'That everybody merges small changes into one main branch at least once a day, and that a broken main is repaired before anything else.',
    kind: 'concept',
  },
  {
    id: 'd3-budget',
    lesson,
    front: 'How long may the tests in a pipeline take, according to DORA?',
    back: 'A few minutes, with an upper limit of about ten. When it takes longer, people collect changes into large ones or go round the check.',
    kind: 'number',
  },
  {
    id: 'd3-critical-path',
    lesson,
    front: 'Which job do you make faster first?',
    back: 'One on the longest path through the job graph, because only that path decides the wait. Then measure again: the longest path may now be another one.',
    kind: 'concept',
  },
  {
    id: 'd3-sharding',
    lesson,
    front: 'What limits the gain from splitting tests over more machines?',
    back: 'Each machine pays the full start-up: wait = start-up + tests ÷ machines. Uneven files and the number of free machines limit it too. Shorten the start-up first.',
    kind: 'trade-off',
  },
  {
    id: 'd3-cache',
    lesson,
    front: 'What makes a cache in a pipeline safe?',
    back: 'Everything that can change the result is in its key, such as the lockfile, the system and the versions. The run also succeeds with an empty cache, only more slowly.',
    kind: 'concept',
  },
  {
    id: 'd3-skipped',
    lesson,
    front:
      'On GitHub: a required workflow is skipped by a path filter, or a required job by its `if`. What happens?',
    back: 'The workflow’s check stays pending, and blocks the merge. The job reports success, and lets it through. Require one final job that always runs and fails unless all others succeeded.',
    kind: 'concept',
  },
  {
    id: 'd3-queue',
    lesson,
    front: 'Merge queue vs requiring an up-to-date branch?',
    back: 'Both catch two changes that pass alone and break together. Up-to-date is simple, but every merge makes the others run again. A queue tests several in line, costs a second run, and suffers from flaky tests.',
    kind: 'trade-off',
  },
  {
    id: 'd3-affected',
    lesson,
    front: 'What is the risk of testing only what a change affects?',
    back: 'A dependency that the tool cannot see, such as a shared table or a file read by its path. It runs nothing, and that is green too. Run everything later, in the queue or before a release.',
    kind: 'trade-off',
  },
  {
    id: 'd3-red-main',
    lesson,
    front: 'Main is red. What do you do first, and what does that not undo?',
    back: 'Revert the change, then look for the cause. It is quick and needs no diagnosis. It returns the code, but not data or a migration that already ran. Open pull requests need an update from main, not a re-run.',
    kind: 'concept',
  },
] satisfies Flashcard[];
