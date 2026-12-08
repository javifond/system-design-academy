import { expect, test } from 'vitest';
import { mockReviewMarkdown, quizReviewMarkdown } from './review-markdown';
import { TEST_MOCK } from './test-mock';
import { TEST_QUIZ } from './test-quiz';

test('builds the fixed review Markdown', () => {
  const markdown = quizReviewMarkdown({
    lessonTitle: 'Client-server model',
    lessonUrl: 'https://example.com/lessons/x',
    quiz: TEST_QUIZ,
    answers: { q1: 'A', q2: 'My q2 answer\nsecond line', q3: 'My q3 answer' },
    selfScore: { q2: ['one'], q3: ['x', 'z'] },
  });
  expect(markdown).toBe(`# Review request: Client-server model
Source: https://example.com/lessons/x

Please grade my answers against the rubric. Point out gaps, wrong claims and what a strong candidate would add.

## Q1 — Trade-offs (multiple choice)

Pick one

- A) a
- B) b
- C) c
- D) d

**My answer:** A) a — ❌ incorrect; correct is B

## Q2 — Production troubleshooting

Why?

**My answer:**

My q2 answer
second line

**Rubric (my self-check):**

- [x] one (2 pt)
- [ ] two (1 pt)
- [ ] three (1 pt)

**Self-score:** 2/4

## Q3 — Design decision

How?

**My answer:**

My q3 answer

**Rubric (my self-check):**

- [x] ex (1 pt)
- [ ] why (1 pt)
- [x] zed (1 pt)

**Self-score:** 2/3
`);
});

test('marks a correct Q1 answer', () => {
  const markdown = quizReviewMarkdown({
    lessonTitle: 'L',
    lessonUrl: 'u',
    quiz: TEST_QUIZ,
    answers: { q1: 'B', q2: 'a', q3: 'b' },
    selfScore: { q2: [], q3: [] },
  });
  expect(markdown).toContain('**My answer:** B) b — ✅ correct');
});

test('mock review keeps notes saved under phases the interview no longer has', () => {
  const markdown = mockReviewMarkdown({
    mock: TEST_MOCK,
    url: 'https://example.com/mock',
    attempt: {
      id: 'test-hld',
      startedAt: '2026-12-08T10:00:00.000Z',
      endedAt: '2026-12-08T10:41:30.000Z',
      notes: { requirements: 'Read heavy', 'deep-dive': 'Cache the scoreboard\nper match' },
    },
  });
  expect(markdown).toContain(`### High-level design (35 min)

_No notes_

### Other notes

Saved under phases this interview no longer has.

#### deep-dive

Cache the scoreboard
per match

## Rubric (my self-check)`);
});

test('mock review has no Other notes section when every note has its phase', () => {
  const markdown = mockReviewMarkdown({
    mock: TEST_MOCK,
    url: 'https://example.com/mock',
    attempt: { id: 'test-hld', startedAt: '2026-12-08T10:00:00.000Z', notes: { design: 'x' } },
  });
  expect(markdown).not.toContain('Other notes');
});

test('builds the mock interview review Markdown', () => {
  const markdown = mockReviewMarkdown({
    mock: TEST_MOCK,
    url: 'https://example.com/mock',
    attempt: {
      id: 'test-hld',
      startedAt: '2026-12-08T10:00:00.000Z',
      endedAt: '2026-12-08T10:41:30.000Z',
      notes: { requirements: 'Read heavy\nLow latency', design: '  ' },
      selfScore: ['r1', 'r3'],
    },
  });
  expect(markdown).toBe(`# Mock interview review: Design a thing
Source: https://example.com/mock

System design (HLD) mock interview. Time used: 41:30 of 45:00.

Please grade this like an interviewer: what a strong candidate would have covered, what I missed, and any wrong claims. Then ask me the follow-up questions one at a time.

## Prompt

Design a thing for many users.

Hypothetical scale.

## My notes

### Requirements (5 min)

Read heavy
Low latency

### Estimation (5 min)

_No notes_

### High-level design (35 min)

_No notes_

## Rubric (my self-check)

- [x] Clarified requirements (1 pt)
- [ ] Estimated load (1 pt)
- [x] Justified the transport (2 pt)
- [ ] Planned for failure (1 pt)

**Self-score:** 3/5

## Follow-up questions for you to ask me

1. What breaks first?
2. How do you scale it ten times?
3. What would you cut?
`);
});
