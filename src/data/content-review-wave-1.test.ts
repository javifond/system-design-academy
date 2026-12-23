import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import hashingCards from './flashcards/topics/consistent-hashing';
import l10Quiz from '../../archive/lessons-26/quizzes/relational-model-indexes';
import l14Quiz from '../../archive/lessons-26/quizzes/replication-sync-async';

// Findings from the wave-1 review (Weeks 3 and 4): each pins a fact a lesson once taught wrongly.

const lesson = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');

const L10 = lesson('10-relational-model-indexes.mdx');
const L11 = lesson('11-acid-isolation-levels.mdx');
const L14 = lesson('14-replication-sync-async.mdx');
const L15 = lesson('15-sharding-partitioning.mdx');
const L16 = lesson('16-consistent-hashing.mdx');

describe('wave-1 review fixes', () => {
  test('L10: keyset-paging indexes match the paging order (no mixed DESC then ASC tiebreaker)', () => {
    const mixed = /\w+_at DESC, id[),]/;
    expect(L10).not.toMatch(mixed);
    expect(l10Quiz.q3.modelAnswer).not.toMatch(mixed);
  });

  test('L11: a shared row stops write skew only when it is locked or updated before the check', () => {
    expect(L11).not.toMatch(/every level catches/);
    expect(L11).toMatch(/before (it|the) checks?/);
  });

  test('L11: CAP consistency is linearizability, as Lesson 18 defines it', () => {
    expect(L11).not.toMatch(/about replicas agreeing/);
    expect(L11).toMatch(/consistency” of CAP in Lesson 18[^.]*lineariz/);
  });

  test('L11: the lock-based engine does not prevent lost update or write skew at read committed', () => {
    expect(L11).not.toMatch(/same anomalies are prevented by waiting/);
  });

  test('L14: with ANY 1, failover must promote the standby with the furthest log position', () => {
    const correct = l14Quiz.q1.options.find((option) => option.correct);
    expect(`${correct?.text ?? ''} ${correct?.why ?? ''}`).toMatch(/furthest/);
    expect(l14Quiz.q3.modelAnswer).toMatch(/furthest/);
    expect(L14).toMatch(/`ANY 1 \(s1, s2\)`[^\n]*furthest/);
    expect(L14).not.toMatch(/No, if you promote that standby/);
  });

  test('L14: the real-case badge names both write-ups the scenario uses', () => {
    expect(L14).toMatch(/<Simplified from="[^"]*GitHub[^"]*GitLab[^"]*" \/>/);
  });

  test('L15: Couchbase vBucket count is tied to its storage engine, not called the default', () => {
    expect(L15).not.toMatch(/with its default storage engine/);
    expect(L15).toMatch(/Couchstore/);
  });

  test('L16: rendezvous stays marked unverified in the archived table; the card states the RFC 2991 rule', () => {
    expect(L16).toMatch(/\| Rendezvous <Verify/);
    const row = L16.split('\n').find((line) => line.startsWith('| Servers can be'));
    const cells = (row ?? '')
      .split('|')
      .map((cell) => cell.trim())
      .filter(Boolean);
    expect(cells.at(-1)).not.toMatch(/weighted/);
    const rendezvous = hashingCards.find((c) => c.id === 'l16-rendezvous');
    expect(rendezvous?.back).toMatch(/pick the highest/);
    expect(rendezvous?.back).not.toMatch(/⚠/);
  });
});
