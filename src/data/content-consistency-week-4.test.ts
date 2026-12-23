import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { COPY as RING_COPY } from '../widgets/hash-ring/copy';
import capCards from './flashcards/topics/cap-pacelc';
import consistencyCards from './flashcards/topics/consistency-patterns';
import hashingCards from './flashcards/topics/consistent-hashing';
import replicationCards from './flashcards/topics/replication-sync-async';
import { GLOSSARY } from './glossary';

const lesson = (file: string): string =>
  readFileSync(new URL(`../../archive/lessons-26/lessons/${file}`, import.meta.url), 'utf8');
/** A card's front and back together: a fact may be dated on either side. */
const card = (cards: { id: string; front: string; back: string }[], id: string): string => {
  const found = cards.find((c) => c.id === id);
  return found ? `${found.front}\n${found.back}` : '';
};

const L14 = lesson('14-replication-sync-async.mdx');
const L15 = lesson('15-sharding-partitioning.mdx');
const L16 = lesson('16-consistent-hashing.mdx');
const L17 = lesson('17-consistency-patterns.mdx');
const L18 = lesson('18-cap-pacelc.mdx');
const WEEK_4 = [L14, L15, L16, L17, L18];

describe('Week 4 dated and corrected facts', () => {
  test('PACELC classifications are labelled as Abadi’s, from 2012', () => {
    expect(L18).toMatch(/\| Per Abadi, 2012 \|/);
    expect(L18).toMatch(/default configuration in 2012/);
    expect(card(capCards, 'l18-abadi-classes')).toMatch(/2012/);
  });

  test('Brewer’s Spanner answer is quoted as “yes” in effect, never “effectively CA”', () => {
    for (const text of [L18, card(capCards, 'l18-spanner')]) {
      expect(text).toMatch(/[“‘]yes[”’] in effect/);
      expect(text).not.toMatch(/effectively `?CA`?/i);
    }
  });

  test('DynamoDB multi-Region strong consistency is described with the limits the docs state, dated', () => {
    expect(L17).toMatch(/As the documentation stood in December 2026/);
    expect(L17).toMatch(/exactly three Regions \(three replicas, or two plus a witness\)/);
    expect(L17).toMatch(/neither time-to-live deletion, local secondary indexes nor transactions/);
    expect(card(consistencyCards, 'l17-dynamodb')).toMatch(/exactly three Regions/);
  });

  test('Cassandra’s num_tokens default is 16 since 4.0, changed from 256, everywhere it appears', () => {
    expect(L16).toMatch(/changed from 256 to 16 in Cassandra 4\.0/);
    expect(L16).toMatch(/value: '16 since 4\.0 \(was 256\)'/);
    expect(card(hashingCards, 'l16-num-tokens')).toMatch(/16 since 4\.0, down from 256/);
    expect(RING_COPY.vnodesSixteen).toMatch(/Cassandra’s default since 4\.0/);
    for (const text of WEEK_4) expect(text).not.toMatch(/default (of|is) 256/i);
  });

  test('GitLab 2017 is told only in the post’s own terms', () => {
    expect(L14).toMatch(/roughly six hours earlier/);
    for (const phrase of [
      /4\.5 ?GB/,
      /six hours of data/i,
      /five backup/i,
      /split brain at GitLab/i,
    ]) {
      expect(L14).not.toMatch(phrase);
    }
  });

  test('Instagram and Pinterest sharding posts, which could not be fetched, are not used', () => {
    for (const text of WEEK_4) expect(text).not.toMatch(/Instagram|Pinterest/);
  });

  test('PostgreSQL’s wording for a missing synchronous standby is the documentation’s own', () => {
    expect(L14).toMatch(
      /“may never be completed if any one of the synchronous standbys should crash”/,
    );
    expect(L14).not.toMatch(/commits wait forever/i);
  });

  test('semi-sync replicas acknowledge receipt, not apply', () => {
    expect(L14).toMatch(/has stored the change but not applied it/);
    expect(card(replicationCards, 'l14-semisync')).toMatch(/not that it has applied it/);
  });

  test('S3 became strongly consistent in December 2020, and the date agrees across lesson, glossary and cards', () => {
    expect(L17).toMatch(/Since December 2020/);
    expect(GLOSSARY.find((entry) => entry.id === 's3')?.definition).toMatch(/Since December 2020/);
    expect(card(consistencyCards, 'l17-s3')).toMatch(/December 2020/);
  });

  test('the mod N fraction is presented as derived, not quoted', () => {
    expect(L16).toMatch(/That figure is derived here, not quoted from a source/);
    expect(L16).toMatch(/\(derived\)/);
  });

  test('Notion’s shard layout agrees between the numbers table and the scenario', () => {
    expect(L15).toMatch(/value: '480 logical shards on 32 physical databases, 15 each'/);
    expect(L15).toMatch(/“480 logical shards evenly distributed across 32 physical databases”/);
  });
});
