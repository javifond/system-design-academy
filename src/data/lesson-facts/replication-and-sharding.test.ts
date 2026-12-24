import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// Facts the original lessons 14 to 16 once had wrong or needed to state with care.
const L5 = readFileSync(
  new URL('../../content/lessons/foundations/05-replication-and-sharding.mdx', import.meta.url),
  'utf8',
);

describe('Lesson 5 facts', () => {
  test('Cassandra’s num_tokens default is 16 since 4.0, changed from 256', () => {
    expect(L5).toMatch(/changed from 256 to 16 in 4\.0/);
    expect(L5).toMatch(/value: '16 since 4\.0 \(was 256\)'/);
    expect(L5).not.toMatch(/default (of|is) 256/i);
  });

  test('GitLab 2017 is told only in the post’s own terms', () => {
    expect(L5).toMatch(/roughly six hours earlier/);
    expect(L5).not.toMatch(/4\.5 ?GB|six hours of data|five backup|split brain at GitLab/i);
  });

  test('PostgreSQL’s wording for a missing synchronous standby is the documentation’s own', () => {
    expect(L5).toMatch(
      /“may never be completed if any one of the synchronous standbys should crash”/,
    );
    expect(L5).not.toMatch(/commits wait forever/i);
  });

  test('semi-sync replicas acknowledge receipt, not apply', () => {
    expect(L5).toMatch(/received is not applied/);
  });

  test('with ANY 1, failover must promote the standby with the furthest log position', () => {
    expect(L5).toMatch(/failover must promote the standby with the furthest log position/);
  });

  test('the mod N fraction is presented as derived, not quoted', () => {
    expect(L5).toMatch(/\(derived here, not quoted\)/);
    expect(L5).toMatch(/\(derived\)/);
  });

  test('Notion’s shard layout agrees between the numbers table and the text', () => {
    expect(L5).toMatch(/value: '480 logical shards on 32 physical databases, 15 each'/);
    expect(L5).toMatch(/“480 logical shards evenly distributed across 32 physical databases”/);
  });

  test('Couchbase’s vBucket count is tied to its storage engine, not called the default', () => {
    expect(L5).toMatch(/1,024 with the Couchstore engine/);
    expect(L5).not.toMatch(/default storage engine/);
  });

  test('how rendezvous hashing scores servers is cited to a source that describes it', () => {
    expect(L5).toMatch(/picks the highest <Cite id="rfc2991" \/>/);
    expect(L5).not.toMatch(/<Verify/);
  });
});
