# Archive

`lessons-26/` holds the original 26 lessons and their quizzes, replaced by the nine condensed
lessons in `src/content/lessons/`. Nothing here is built into the site: widget imports in these
files no longer resolve.

They stay for two reasons:

- they are the source text, with citations, for the condensed lessons;
- `src/data/coverage.test.ts` reads their headings to prove that every topic has a new home.

`src/data/coverage.ts` maps each original topic to the lesson and section that covers it now.
