import type { Flashcard } from '../schemas';

const lesson = 'securing-ai-features';

export default [
  {
    id: 's8-no-parameters',
    lesson,
    front:
      'Why is there no cure for prompt injection like parameterised queries for SQL injection?',
    back: 'A database receives the statement and the values separately. A model gets one stream of tokens, with no second channel for data. So the design must hold when the model is fooled.',
    kind: 'concept',
  },
  {
    id: 's8-direct-indirect',
    lesson,
    front: 'Direct vs indirect prompt injection: who is the attacker?',
    back: 'Direct: the user types it. Indirect: it hides in something that the model reads, and the user is the victim. The second borrows an honest user’s rights, and its author needs no account.',
    kind: 'concept',
  },
  {
    id: 's8-search-rights',
    lesson,
    front: 'Where do permissions belong in retrieval, and why not later?',
    back: 'Inside the search query, with the user and the company from the session. A filter afterwards still searches everybody’s data and can reveal hints. Asking the model fails, because it has already read the text.',
    kind: 'concept',
  },
  {
    id: 's8-image-leak',
    lesson,
    front: 'How can a Markdown answer send data out with no click?',
    back: 'It holds a picture whose address contains the data. The browser fetches it at once. Remove images and outside links from model text, and add a short `img-src` list as a second layer.',
    kind: 'concept',
  },
  {
    id: 's8-schema',
    lesson,
    front: 'What does a schema on model output not check?',
    back: 'The meaning. An attacker’s address is a valid address, a wrong amount is a valid amount, and a text field can hold a harmful picture. The server must still check rights and values.',
    kind: 'concept',
  },
  {
    id: 's8-confirmation',
    lesson,
    front: 'What makes a confirmation safe when the model may be fooled?',
    back: 'The server draws it from the stored proposal, with the real recipient and amount, and not from the model’s summary. The button calls an endpoint that is not a tool, and it checks the rights again.',
    kind: 'concept',
  },
  {
    id: 's8-odds-or-holds',
    lesson,
    front: 'Which controls only lower the odds, and which hold when the model is fooled?',
    back: 'Lower the odds: prompts, marking data, resistant models, guardrail models. Hold: rights in the search, server checks on tool calls, no images or outside links, tools left out.',
    kind: 'trade-off',
  },
  {
    id: 's8-twelve-defences',
    lesson,
    front:
      'What happened to 12 published defences when attackers adapted to each one (October 2025)?',
    back: 'All 12 were bypassed, most of them more than 90% of the time. The attackers were skilled researchers with a large budget. Distrust a test in which the attacker does not adapt.',
    kind: 'number',
  },
  {
    id: 's8-test-harm',
    lesson,
    front: 'How do you test an AI feature so that the result can block a release?',
    back: 'Swap in a fake model that always obeys the attacker. The test passes when no data leaves and nothing changes. Run it on each change of prompt, model, tool or page. Track how often the real model is fooled as a trend.',
    kind: 'concept',
  },
] satisfies Flashcard[];
