import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import quiz from '../quizzes/immutable-artifacts';

// Every sourced figure here was checked against its source in December 2026.

const LESSON = readFileSync(
  new URL('../../content/lessons/testing-deployment/04-immutable-artifacts.mdx', import.meta.url),
  'utf8',
);
const literal = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const minutes = (time: string): number => {
  const [hours = 0, mins = 0] = time.split(':').map(Number);
  return hours * 60 + mins;
};

describe('Testing and deployment lesson 4 figures', () => {
  test.each([
    [
      'The tag `node:lts-slim` in the official lists of 21 and 28 October 2026',
      'Node 24.22.1, then Node 26.13.0',
      'node-tags-after',
    ],
    [
      'Length of the encoded part of a SHA-256 digest',
      '64 hexadecimal characters',
      'oci-descriptor',
    ],
    [
      'How long a Node long-term support line typically gets critical fixes',
      '30 months',
      'node-releases',
    ],
    [
      'Old ReplicaSets that a Kubernetes Deployment keeps for going back, by default',
      '10',
      'k8s-deployment',
    ],
    [
      'How soon Amazon’s registry removes an image that matches a clean-up rule',
      'Within 24 hours',
      'ecr-lifecycle',
    ],
  ])('%s', (label, value, source) => {
    expect(LESSON).toMatch(
      new RegExp(
        `label: ${literal(label)}\\n\\s+value: '${literal(value)}'\\n\\s+illustrative: false\\n\\s+sourceId: ${source}\\n`,
      ),
    );
  });

  test('the moved tag is cited to two fixed versions of the official list', () => {
    expect(LESSON).toMatch(
      /21 October 2026 it is Node 24\.22\.1 on Debian bookworm <Cite id="node-tags-before"/,
    );
    expect(LESSON).toMatch(
      /One week later it is Node 26\.13\.0 on Debian trixie <Cite id="node-tags-after"/,
    );
    expect(LESSON).toContain('official-images/blob/74ff70c42bd53c80b1fed4e20308d6f340f20a30/');
    expect(LESSON).toContain('official-images/blob/ab8a9d5fa655fa97194f2bfb17bf32735ec85a93/');
  });

  test('the Dockerfile keeps the practices that the lesson teaches', () => {
    const dockerfile = /```dockerfile\n([\s\S]*?)```/.exec(LESSON)?.[1] ?? '';
    expect(dockerfile).toMatch(/^FROM node:26\.15\.1-trixie-slim@sha256:\S+ AS base$/m);
    expect(dockerfile.match(/^FROM (?!base\b)/gm)).toHaveLength(1);
    expect(dockerfile).toMatch(/--mount=type=secret,id=npmrc\S* npm ci$/m);
    expect(dockerfile).not.toMatch(/npm install/);
    expect(dockerfile.indexOf('npm ci')).toBeLessThan(dockerfile.indexOf('COPY . .'));
    expect(dockerfile).toMatch(/^USER node$/m);
  });

  test('supported Node versions are those of December 2026', () => {
    expect(LESSON).toMatch(/In December 2026 those are 22, 24 and 26\./);
  });

  test('writeHeader exists in Node 24 and is gone in Node 26', () => {
    expect(LESSON).toMatch(/# 24\.22\.1: function\s+26\.13\.0: undefined/);
    expect(LESSON).toMatch(/Node 26 removed that method <Cite id="node-26" \/>/);
  });

  test('the scenario’s dates fall on the days that it names', () => {
    const day = (iso: string) =>
      new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', {
        weekday: 'long',
        timeZone: 'UTC',
      });
    expect(day('2026-10-27')).toBe('Tuesday');
    expect(day('2026-11-06')).toBe('Friday');
    expect(LESSON).toContain('**Tuesday 27 October.**');
    expect(LESSON).toContain('**Friday 6 November, 17:40.**');
    expect((Date.parse('2026-11-06') - Date.parse('2026-10-27')) / 86_400_000).toBe(10);
    expect(LESSON).toContain('Ten days of staging');
  });

  test('the scenario’s unconfirmed orders follow from its own times', () => {
    expect(LESSON).toContain('**18:04.** The new version serves all traffic. The health checks');
    expect(LESSON).toContain('**18:43.** They go back');
    const wait = minutes('18:43') - minutes('18:04');
    expect(LESSON).toContain(
      `That is ${String(wait)} minutes at 300 orders a minute: ${(wait * 300).toLocaleString('en-GB')} orders`,
    );
  });

  test('the quiz’s sums agree with its prompts', () => {
    const copies = quiz.q2.prompt.match(/@sha256:(9c41|e07b)/g) ?? [];
    expect(copies).toHaveLength(6);
    expect(copies.filter((c) => c.endsWith('9c41'))).toHaveLength(4);
    expect((60 * 25) / 60).toBe(25);
    expect((60 * 40) / 60).toBe(40);
    expect(57 / 60).toBe(0.95);
    expect(quiz.q3.modelAnswer).toContain('57 of 60 hospitals, 95%');
    expect((8 * 65) / 60).toBeLessThan(9);
    expect(quiz.q3.modelAnswer).toContain('8 × 65 minutes, less than nine hours');
  });
});
