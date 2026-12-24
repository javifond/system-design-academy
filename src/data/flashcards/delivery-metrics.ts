import type { Flashcard } from '../schemas';

const lesson = 'delivery-metrics';

export default [
  {
    id: 'd9-five',
    lesson,
    front: 'Which five delivery metrics does DORA use, and in which two groups?',
    back: 'Throughput: change lead time, deployment frequency, failed deployment recovery time. Instability: change fail rate, deployment rework rate.',
    kind: 'concept',
  },
  {
    id: 'd9-recovery',
    lesson,
    front: 'Why did DORA replace MTTR with failed deployment recovery time in 2023?',
    back: 'The old metric mixed bad releases with failures that no change caused, such as a data centre outage. The new one counts only failures that a deployment caused.',
    kind: 'concept',
  },
  {
    id: 'd9-fail-rework',
    lesson,
    front: 'Change fail rate vs deployment rework rate?',
    back: 'Fail rate: the share of deployments that needed immediate intervention. Rework rate: the share that were unplanned and happened because of an incident. One counts what broke, and the other counts the repairs.',
    kind: 'trade-off',
  },
  {
    id: 'd9-clock',
    lesson,
    front: 'What do you lose if lead time starts at the merge and not at the commit?',
    back: 'The wait for a review, which is often the longest part. DORA starts at the commit. GitLab’s built-in metric starts at the merge, so check the tool before you compare.',
    kind: 'trade-off',
  },
  {
    id: 'd9-join',
    lesson,
    front: 'Which mistake in a query makes the change fail rate wrong without an error?',
    back: 'Joining deployments to their changes and then counting rows. A deployment with seven changes counts seven times. Count deployments alone, and print “12 of 80” beside the percentage.',
    kind: 'concept',
  },
  {
    id: 'd9-speed-stability',
    lesson,
    front: 'Do speed and stability go together, according to DORA?',
    back: 'For most teams they are correlated, so they are not a trade-off. But it is a survey: in 2024 the “high” group had a 20% change fail rate and the slower “medium” group 10%.',
    kind: 'number',
  },
  {
    id: 'd9-goodhart',
    lesson,
    front: 'What does Goodhart’s law say, and what do you do in place of a target?',
    back: 'When a metric becomes a target, it ceases to be a good measure. Choose one improvement, predict which metric it moves, and name a second one that must not get worse.',
    kind: 'concept',
  },
  {
    id: 'd9-approval',
    lesson,
    front: 'Change approval board vs peer review with automatic checks?',
    back: 'DORA found no evidence that formal external approval goes with a lower change fail rate, and it slows delivery. Peer review also meets separation of duties. Keep the board for coordination and business risk.',
    kind: 'trade-off',
  },
  {
    id: 'd9-ai',
    lesson,
    front: 'What did DORA’s surveys associate with more AI adoption in 2024 and in 2025?',
    back: '2024: an estimated 1.5% less throughput and 7.2% less stability for each 25% more adoption. 2025: more throughput, and still less stability. Associations, not predictions for one team.',
    kind: 'number',
  },
] satisfies Flashcard[];
