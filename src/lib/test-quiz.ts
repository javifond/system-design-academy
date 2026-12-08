import type { Quiz } from '../data/schemas';

export const TEST_QUIZ: Quiz = {
  lesson: 'client-server-request-lifecycle',
  q1: {
    prompt: 'Pick one',
    options: [
      { id: 'A', text: 'a', correct: false, why: 'Not a.' },
      { id: 'B', text: 'b', correct: true, why: 'Yes b.' },
      { id: 'C', text: 'c', correct: false, why: 'Not c.' },
      { id: 'D', text: 'd', correct: false, why: 'Not d.' },
    ],
  },
  q2: {
    prompt: 'Why?',
    modelAnswer: 'Because.',
    rubric: [
      { id: 'one', criterion: 'one', points: 2 },
      { id: 'two', criterion: 'two', points: 1 },
      { id: 'three', criterion: 'three', points: 1 },
    ],
  },
  q3: {
    prompt: 'How?',
    modelAnswer: 'Like so.',
    rubric: [
      { id: 'x', criterion: 'ex', points: 1 },
      { id: 'y', criterion: 'why', points: 1 },
      { id: 'z', criterion: 'zed', points: 1 },
    ],
  },
};
