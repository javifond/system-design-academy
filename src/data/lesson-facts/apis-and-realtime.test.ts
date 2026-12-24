import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import gatewayCards from '../flashcards/topics/api-gateways-bff';
import grpcCards from '../flashcards/topics/graphql-vs-grpc';
import restCards from '../flashcards/topics/rest-design-status-codes';
import quiz from '../quizzes/apis-and-realtime';

// Facts an earlier version of this content once had wrong, or that appear in more than one place.

const LESSON = readFileSync(
  new URL('../../content/lessons/foundations/03-apis-and-realtime.mdx', import.meta.url),
  'utf8',
);
const back = (cards: { id: string; back: string }[], id: string): string =>
  cards.find((card) => card.id === id)?.back ?? '';

describe('Lesson 3 facts', () => {
  test('the 243× retry figure is three attempts per layer (3⁵), as in Lesson 1, not three retries', () => {
    for (const text of [LESSON, back(gatewayCards, 'l8-timeouts')])
      expect(text).not.toMatch(/three retries at each of five layers/i);
    expect(LESSON).toMatch(/Lesson 1’s 243 comes from five layers each trying three times/);
    expect(LESSON).toMatch(/Three layers with three attempts each [^.]*3³ = 27/);
  });

  test('`400` is the general client error, not only for requests that cannot be parsed', () => {
    expect(LESSON).toMatch(/`400` general or malformed/);
    expect(back(restCards, 'l6-400-422')).toMatch(/general client error/);
  });

  test('the Google Cloud follow-up quotes the report exactly (“fails open”)', () => {
    expect(LESSON).toMatch(/“is isolated and fails open” <Cite id="google-cloud-2025" \/>/);
  });

  test('gRPC sets no deadline by default, in the lesson and on the card', () => {
    expect(LESSON).toMatch(/“By default, gRPC does not set a deadline”/);
    expect(back(grpcCards, 'l7-deadline')).toMatch(/^None/);
  });

  test('retries happen at one layer, and each layer waits less than its caller', () => {
    expect(LESSON).toMatch(/Retry at one layer/);
    expect(LESSON).toMatch(/Give each layer a little less time than the layer calling it/);
    const budget =
      /The app waits (\d+) s, the gateway (\d+), the BFF (\d+) in total, and checkout gives payments (\d+)/.exec(
        LESSON,
      );
    const seconds = budget?.slice(1).map(Number) ?? [];
    expect(seconds).toHaveLength(4);
    expect(seconds).toEqual(seconds.toSorted((a, b) => b - a));
    expect(new Set(seconds).size).toBe(4);
  });

  test('British “towards”, not “toward”', () => {
    expect(LESSON + JSON.stringify(quiz)).not.toMatch(/\btoward\b/i);
  });
});
