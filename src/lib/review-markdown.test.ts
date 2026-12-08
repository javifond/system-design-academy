import { expect, test } from 'vitest';
import { quizReviewMarkdown } from './review-markdown';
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
