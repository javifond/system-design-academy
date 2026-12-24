import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { GLOSSARY } from '../glossary';

// Facts the original lessons 23 and 24 were once wrong or careless about, pinned in the lesson
// that replaces them.

const LESSON = readFileSync(
  new URL('../../content/lessons/foundations/08-services-and-events.mdx', import.meta.url),
  'utf8',
);
const section = (heading: string): string => {
  const start = LESSON.indexOf(`### ${heading}\n`);
  if (start === -1) throw new Error(`No section “${heading}”`);
  const end = LESSON.slice(start + 4).search(/^##/m);
  return LESSON.slice(start, end === -1 ? undefined : start + 4 + end);
};

describe('Lesson 8 figures and dates', () => {
  test.each([
    ['Uber critical microservices, July 2020', 'About 2,200, grouped into 70 domains'],
    ['Segment services merged back into one, July 2018', 'Over 140'],
    [
      'Prime Video monitoring service moved into one process, March 2023',
      'Infrastructure cost down by over 90%',
    ],
    ['Shopify core monolith, September 2020', 'Over 2.8 million lines of Ruby in 37 components'],
    ['Amazon SQS default visibility timeout', '30 seconds'],
    [
      'RabbitMQ quorum queue default delivery limit, since 4.0',
      '20 deliveries, then dead-lettered or dropped',
    ],
    [
      'PagerDuty, August 2025, new Kafka producers per hour at peak',
      'Nearly 4.2 million, 84× its usual rate',
    ],
  ])('%s', (label, value) => {
    expect(LESSON).toMatch(new RegExp(`label: ${label}\\n\\s+value: '${value}'`));
  });

  test('the scenario’s sums add up', () => {
    const [arrive, consumers, each, seconds] = [200, 4, 25, 600] as const;
    const lag = (arrive - consumers * each) * seconds;
    expect(lag).toBe(60_000);
    expect(lag / (consumers * each)).toBe(600);
    expect(LESSON).toMatch(/to 60,000 after ten minutes/);
    expect(LESSON).toMatch(/60,000 ÷ 100 = 600 seconds/);
    expect(LESSON).toMatch(/200 ÷ 25 = 8 consumers/);
  });
});

describe('Lesson 8 says only what its sources say', () => {
  test('Prime Video’s move is one monitoring service, not the whole of Prime Video', () => {
    expect(LESSON).toMatch(/One monitoring service, not Prime Video’s architecture/);
  });

  test('Conway is quoted in his 1968 wording, not the later paraphrase', () => {
    expect(LESSON).toMatch(
      /constrained to produce designs which are copies of the communication structures/,
    );
  });

  test('one consumer per partition is scoped to consumer groups, with share groups as the exception', () => {
    const brokers = section('Kafka, RabbitMQ, SQS');
    expect(brokers).toMatch(/Within a <Term id="consumer-group">/);
    expect(brokers).toMatch(/Share groups, production-ready in Kafka 4\.2/);
  });

  test('automatic offset commits lose records only when polling runs ahead of processing', () => {
    expect(LESSON).toMatch(/If you poll again before finishing the last batch/);
  });

  test('the idempotent producer covers its own retries in one session, not repeats or restarts', () => {
    expect(LESSON).toMatch(/only the client’s own retries within one session/);
  });

  test('exactly once for an email, SMS or charge needs the receiver; the window is named', () => {
    const delivery = section('Delivery guarantees and idempotent consumers');
    expect(delivery).toMatch(/window between doing it and recording it/);
    expect(delivery).toMatch(/Only the receiver can close it/);
    // The glossary sends readers of “SMS” here.
    expect(GLOSSARY.find((entry) => entry.id === 'sms')?.lesson).toBe('services-and-events');
    expect(delivery).toMatch(/\bSMS\b/);
  });

  test('sagas are taught with compensations, their order and both ways to coordinate', () => {
    const sagas = section('Outbox and sagas');
    for (const idea of [/compensat/, /idempotent/, /[Cc]horeography/, /orchestration/, /outbox/])
      expect(sagas).toMatch(idea);
    expect(sagas).toMatch(/cannot undo last/);
  });

  test('lag ÷ consumption rate is drain arithmetic; Little’s Law uses the arrival rate', () => {
    const lag = section('Lag and back-pressure');
    expect(lag).toMatch(/20,000 ÷ 1,000 = \*\*20 seconds\*\*/);
    expect(lag).toMatch(/arrival rate/);
    expect(lag).toMatch(/steady state/);
  });
});
