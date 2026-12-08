import type { Mock } from '../data/schemas';

/** Small valid mock prompt for unit tests. */
export const TEST_MOCK: Mock = {
  id: 'test-hld',
  kind: 'hld',
  title: 'Design a thing',
  prompt: 'Design a thing for many users.',
  scale: 'Hypothetical scale.',
  bestAfterWeek: 2,
  phases: [
    { id: 'requirements', name: 'Requirements', minutes: 5, guidance: 'Ask.' },
    { id: 'estimation', name: 'Estimation', minutes: 5, guidance: 'Count.' },
    { id: 'design', name: 'High-level design', minutes: 35, guidance: 'Draw.' },
  ],
  rubric: [
    { id: 'r1', criterion: 'Clarified requirements', points: 1 },
    { id: 'r2', criterion: 'Estimated load', points: 1 },
    { id: 'r3', criterion: 'Justified the transport', points: 2 },
    { id: 'r4', criterion: 'Planned for failure', points: 1 },
  ],
  followUps: ['What breaks first?', 'How do you scale it ten times?', 'What would you cut?'],
};
