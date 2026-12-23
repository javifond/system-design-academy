import { describe, expect, test } from 'vitest';
import { MOCKS } from './mocks';
import { MOCKS_WEEK_6 } from './mocks-week-6';

const find = (id: string) => MOCKS.find((m) => m.id === id);
const minutes = (id: string) => find(id)?.phases.reduce((sum, phase) => sum + phase.minutes, 0);
const rubricText = (id: string) =>
  find(id)
    ?.rubric.map((r) => r.criterion)
    .join('\n') ?? '';

describe('Week 6 mocks', () => {
  test('the week adds one system design and one code design prompt, both best after Week 3', () => {
    expect(MOCKS_WEEK_6.map((m) => [m.id, m.kind, m.bestAfterWeek])).toEqual([
      ['notification-service', 'hld', 3],
      ['event-bus', 'lld', 3],
    ]);
  });

  test('the notification service is a 45-minute interview with the default system design phases', () => {
    expect(find('notification-service')?.title).toBe('A notification service (push, email, SMS)');
    expect(minutes('notification-service')).toBe(45);
    expect(find('notification-service')?.phases.map((p) => [p.name, p.minutes])).toEqual([
      ['Requirements', 5],
      ['Estimation', 5],
      ['API and data model', 10],
      ['High-level design', 10],
      ['Deep dive', 10],
      ['Wrap-up', 5],
    ]);
    expect(find('notification-service')?.scale).toMatch(/^Hypothetical scale/);
  });

  test('its rubric covers channel queues, duplicates, preferences and provider failover', () => {
    const rubric = rubricText('notification-service');
    for (const topic of [
      /dead-letter/i,
      /backoff/i,
      /idempoten|de-dup/i,
      /quiet hours/i,
      /rate limit/i,
      /failover/i,
      /back-pressure/i,
    ])
      expect(rubric).toMatch(topic);
    expect(find('notification-service')?.followUps.length).toBeGreaterThanOrEqual(3);
  });

  test('the event bus is a 45-minute code design interview with the same phases as the rate limiter', () => {
    expect(find('event-bus')?.title).toBe('A typed in-process event bus in TypeScript');
    expect(minutes('event-bus')).toBe(45);
    expect(find('event-bus')?.phases.map((p) => [p.id, p.minutes])).toEqual(
      find('rate-limiter')?.phases.map((p) => [p.id, p.minutes]),
    );
  });

  test('its rubric covers the typed event map, leaks, isolated failures and stated ordering', () => {
    const rubric = rubricText('event-bus');
    for (const topic of [/generic/i, /unsubscribe/i, /leak/i, /error/i, /async/i, /order/i])
      expect(rubric).toMatch(topic);
    expect(find('event-bus')?.followUps.length).toBeGreaterThanOrEqual(3);
  });
});
