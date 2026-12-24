# 0001: Courses live under /courses/<course>/, and old URLs are not kept

- Status: accepted
- Date: 2026-12-24
- Invariants: retires `COURSE-old-urls`; narrows `COURSE-topic-coverage` to the foundations course

## Context

The site was built for one nine-lesson course: lesson order, unlocking, the plan, the cheatsheet and the home page all read one lesson list. More nine-lesson courses are coming, the first of them on harness engineering. "System Design Academy" named both the site and its only course.

## Decision

- System Design Academy is the academy. Its first course is now "System design foundations", slug `foundations`.
- A course has its dashboard at `/courses/<course>`, its lessons at `/courses/<course>/lessons/<slug>`, and its own `plan` and `cheatsheet`, plus `mock` if it has mock interviews. The glossary and the flashcards are shared.
- Lesson numbers restart in each course, and each course opens at its own lesson 1. Lesson slugs are unique across the academy, because saved progress is keyed by slug alone.
- The foundations plan date stays in `plan.startDate`, where every released version saved it. Other courses use `plan.startDates`.
- Old URLs are not kept. The owner decided that the site can change, so every redirect in `vercel.json` is removed and `COURSE-old-urls` is retired.

## Alternatives rejected

- **`/<course>/...`**: shorter, but course names would share the top level with `glossary` and every later shared page.
- **`/lessons/<slug>` for every course**: moves no lesson, but the address would not say which course a lesson belongs to.
- **Redirects from the old lesson, plan, cheatsheet and mock addresses**: 38 rules to maintain for links the owner does not need.

## Consequences

- Saved progress must keep loading in full: moving a page never changes a lesson slug.
- An old bookmark shows the not-found page, or the offline page without a connection. Both link to the home page.
- A learner with a lesson open during the deploy that ships this reaches the not-found page when they reload to update.
