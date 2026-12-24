import type { Flashcard } from '../schemas';

const lesson = 'ai-and-gpu-cost';

export default [
  {
    id: 'p7-good-answer',
    lesson,
    front: 'How do you work out the cost of a good answer?',
    back: '(Tokens × price + checking) ÷ share accepted. A model that costs 20 times as much in tokens can still give the cheaper good answer, if fewer answers are rejected.',
    kind: 'concept',
  },
  {
    id: 'p7-levers',
    lesson,
    front: 'Four levers on the cost of an AI feature, in order?',
    back: 'Send fewer tokens and ask for fewer. Cache the start that calls share. Route easy requests to a small model, with a check. Batch whatever nobody is waiting for.',
    kind: 'concept',
  },
  {
    id: 'p7-cache-pays',
    lesson,
    front: 'When does a prompt cache pay for its write on Claude Sonnet 5.6?',
    back: 'A write costs 1.25 times the input price for five minutes, or 2 times for an hour. A read costs 0.05 times. So one read pays for the first, and two for the second.',
    kind: 'number',
  },
  {
    id: 'p7-cache-rush',
    lesson,
    front: '80 users press the button in the same second. Why does the prompt cache not help them?',
    back: 'An entry can be read only after the first response starts. All 80 pay for a write. Fill the cache shortly before a rush that you can predict.',
    kind: 'concept',
  },
  {
    id: 'p7-routing',
    lesson,
    front: 'Small model first, strong model for what fails the check. When is it cheaper?',
    back: 'While the share passed on is below 1 − (small model + check) ÷ strong model. The check also lets some poor answers through, and that cost is not on the bill.',
    kind: 'trade-off',
  },
  {
    id: 'p7-batch',
    lesson,
    front: 'What do you give up for the half price of a batch?',
    back: 'The time of delivery. Claude batches mostly finish within an hour, but requests can expire after 24 hours. Decide in advance what happens to those that are late.',
    kind: 'trade-off',
  },
  {
    id: 'p7-two-waits',
    lesson,
    front: 'Time to first token vs time between tokens: what improves each?',
    back: 'First token: a shorter prompt, a cached start, a shorter queue. Between tokens: a smaller model, or fewer requests at once on a GPU. A shorter answer ends sooner and changes neither.',
    kind: 'trade-off',
  },
  {
    id: 'p7-gpu-busy',
    lesson,
    front: 'nvidia-smi shows 100% GPU utilisation. What do you know?',
    back: 'That at least one program was running on the card during the whole sample. Not how much of the card it used. Compare tokens a second with your own load test instead.',
    kind: 'concept',
  },
  {
    id: 'p7-rent-or-own',
    lesson,
    front: 'Rent a model by the token, or run your own GPUs?',
    back: 'Break-even busy share = cost of a token on a full server ÷ what you pay for a token now. Size the servers for the peak first: a small monthly total with a sharp peak favours renting.',
    kind: 'trade-off',
  },
] satisfies Flashcard[];
