import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import gatewayCards from './flashcards/topics/api-gateways-bff';
import restCards from './flashcards/topics/rest-design-status-codes';

const lesson = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');
const back = (cards: { id: string; back: string }[], id: string): string =>
  cards.find((card) => card.id === id)?.back ?? '';

describe('facts that appear in more than one place agree', () => {
  test('the 243× retry figure is three attempts per layer (3⁵), as in Lesson 1, not three retries', () => {
    const l8 = lesson('08-api-gateways-bff.mdx');
    expect(l8).not.toMatch(/label: Three retries at each of five layers/);
    expect(l8).toMatch(/label: Three attempts at each of five layers/);
    expect(back(gatewayCards, 'l8-timeouts')).not.toMatch(/three retries at each of five layers/i);
  });

  test('`400` is the general client error, not only for requests that cannot be parsed', () => {
    expect(lesson('06-rest-design-status-codes.mdx')).not.toMatch(
      /`400` is for requests the server cannot parse/,
    );
    expect(back(restCards, 'l6-400-422')).not.toMatch(/the server cannot parse the request/);
  });
});
