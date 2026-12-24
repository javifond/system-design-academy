import type { Flashcard } from '../schemas';

const lesson = 'production-debugging';

export default [
  {
    id: 'o7-harm-first',
    lesson,
    front: 'What must you know before you can stop the harm?',
    back: 'Where the fault is: which release, flag, region or server. You do not need to know why. Prefer an action that you can undo, and keep one bad copy as evidence.',
    kind: 'concept',
  },
  {
    id: 'o7-one-line',
    lesson,
    front: 'Which four parts belong in a one-line problem statement?',
    back: 'What is wrong, for whom, since when, and what is not affected. The last part is often forgotten, and it excludes the most.',
    kind: 'concept',
  },
  {
    id: 'o7-prediction',
    lesson,
    front: 'What do you write down before each check?',
    back: 'What you will see if the hypothesis is right, and what if it is wrong. If both look the same, choose another check.',
    kind: 'concept',
  },
  {
    id: 'o7-halving',
    lesson,
    front: 'How many checks find 1 suspect among 100, and among 1,000, by halving?',
    back: 'About 7 and about 10. One after another, it could take 100 and 1,000.',
    kind: 'number',
  },
  {
    id: 'o7-exit-125',
    lesson,
    front: 'What does exit code 125 mean in `git bisect run`?',
    back: 'This commit cannot be tested, for example because it does not build. Git skips it. 0 means good, and any other code from 1 to 127 means bad.',
    kind: 'concept',
  },
  {
    id: 'o7-all-back',
    lesson,
    front: 'What do you gain and lose by turning back all recent changes at once?',
    back: 'The harm stops quickly, even if two changes only fail together. But the best evidence goes too. Bring them back one by one, on a small share of traffic.',
    kind: 'trade-off',
  },
  {
    id: 'o7-pair',
    lesson,
    front: 'Each change works alone, and together they fail. How do you notice?',
    back: 'Test in both directions. Removing either one repairs the broken system, but adding one to a healthy system does not break it. Then look for the partner.',
    kind: 'concept',
  },
  {
    id: 'o7-rare-fault',
    lesson,
    front: 'A fault hits 1 request in 20. How many good tries before you may say that it is gone?',
    back: '59, for a chance of luck below 5%. After 20 good tries, it is still 36%. In a bisection, one false “good” sends you to the wrong half.',
    kind: 'number',
  },
  {
    id: 'o7-cloudflare',
    lesson,
    front: 'Why did Cloudflare first suspect an attack on 18 November 2025?',
    back: 'The errors came and went, the status page failed by coincidence, and there had been large attacks before. In fact a bad file was made every few minutes, but not each time.',
    kind: 'concept',
  },
] satisfies Flashcard[];
