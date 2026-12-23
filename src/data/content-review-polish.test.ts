import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import isolationCards from './flashcards/topics/acid-isolation-levels';
import l8Quiz from '../../archive/lessons-26/quizzes/api-gateways-bff';
import l11Quiz from '../../archive/lessons-26/quizzes/acid-isolation-levels';

// Deferred findings from the four build waves, fixed in the polish phase: each pins a fact or a
// spelling a lesson once had wrong.

const lesson = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');

const L8 = lesson('08-api-gateways-bff.mdx');
const L10 = lesson('10-relational-model-indexes.mdx');
const L11 = lesson('11-acid-isolation-levels.mdx');

describe('polish review fixes', () => {
  test('L8: the Google Cloud follow-up quotes the report exactly (“fails open”)', () => {
    // Report: “We will modularize Service Control's architecture, so the functionality is
    // isolated and fails open.”
    expect(L8).not.toMatch(/make the checks “fail open”/);
    expect(L8).toMatch(/“is isolated and fails open” <Cite id="google-cloud-2025" \/>/);
  });

  test('L8 quiz: British “towards”, not “toward”', () => {
    expect(JSON.stringify(l8Quiz)).not.toMatch(/\bToward\b|\btoward\b/);
    expect(l8Quiz.q3.modelAnswer).toMatch(/\*\*Towards federation:\*\*/);
  });

  test('L11: serializable blocks beyond repeatable read only as READ ONLY DEFERRABLE', () => {
    const exception = /`SERIALIZABLE READ ONLY DEFERRABLE`/;
    expect(L11).not.toMatch(/Serializable adds no blocking beyond repeatable read <Cite/);
    expect(L11).toMatch(exception);
    expect(L11).toMatch(/“will block until it can establish this fact”/);
    const why = l11Quiz.q1.options.map((o) => o.why).join(' ');
    expect(why).toMatch(/no blocking beyond repeatable read/);
    expect(why).toMatch(exception);
    const card = isolationCards.find((c) => c.back.includes('Serializable snapshot isolation'));
    expect(card?.back).not.toMatch(/No extra blocking;/);
    expect(card?.back).toMatch(/`READ ONLY DEFERRABLE`/);
  });

  test('L10: RFC 9562’s order-of-magnitude sentence is cited to section 6.11 (Sorting)', () => {
    expect(L10).not.toMatch(/section 2\.1 and 6\.10/);
    expect(L10).toMatch(
      /title: 'RFC 9562: Universally Unique IDentifiers \(UUIDs\), sections 2\.1 and 6\.11'/,
    );
  });
});
