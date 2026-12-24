import type { Flashcard } from '../schemas';

const lesson = 'feature-flags';

export default [
  {
    id: 'd7-deploy-release',
    lesson,
    front: 'Deploying vs releasing?',
    back: 'Deploying puts new code on the servers. Releasing lets people use it. A feature flag separates them, so that a release is a decision and not a build.',
    kind: 'concept',
  },
  {
    id: 'd7-kinds',
    lesson,
    front: 'Which flags are temporary, and which may stay?',
    back: 'Temporary: release, experiment and operational flags. Unleash expects 40, 40 and 7 days. Permanent: kill switches, which need regular tests, and permissions, which are better kept in the product’s own data.',
    kind: 'concept',
  },
  {
    id: 'd7-hash',
    lesson,
    front: 'How does a flag give 5% of users a stable answer?',
    back: 'Hash the flag key and the user ID into a fixed bucket, and compare it with the percentage. Growing to 25% keeps the first 5%, because their buckets are still below the limit.',
    kind: 'concept',
  },
  {
    id: 'd7-hash-key',
    lesson,
    front: 'Why does the flag key belong in the hash?',
    back: 'Without it, each user has one number for all flags, so the same people are first for every risky change, and experiments influence each other.',
    kind: 'concept',
  },
  {
    id: 'd7-decide-once',
    lesson,
    front: 'Two services read the same flag. What can go wrong, and what do you do?',
    back: 'They fetch new rules at different moments, so they can disagree within one request. Decide once where the request enters, pass the result on, and store it if the work outlives the request.',
    kind: 'concept',
  },
  {
    id: 'd7-server-browser',
    lesson,
    front: 'Evaluate a flag on the server vs in the browser?',
    back: 'Server: the right version at once, and rules and names stay private. Browser: works without a server of your own, but the page can flicker, and users can read flag names and both versions of the code.',
    kind: 'trade-off',
  },
  {
    id: 'd7-fallback',
    lesson,
    front: 'When does a safe fallback become a dangerous one?',
    back: 'When the rollout reaches 100% and the default in the code still says “off”. In the next flag outage, new servers run an old path that nobody has used for months.',
    kind: 'trade-off',
  },
  {
    id: 'd7-combinations',
    lesson,
    front: 'Ten on/off flags: how many combinations, and which do you test?',
    back: '2^10 = 1,024. Test production as it is, the same with each flag that you will change, and every flag at its fallback: 1 + 10 + 1 = 12. Add pairs that touch the same code.',
    kind: 'number',
  },
  {
    id: 'd7-knight',
    lesson,
    front: 'What did a reused flag do at Knight Capital on 1 August 2012?',
    back: 'One of eight servers had missed the new code. There the flag activated old code, unused since 2003. In about 45 minutes it led to a loss of over $460 million, according to the SEC.',
    kind: 'number',
  },
] satisfies Flashcard[];
