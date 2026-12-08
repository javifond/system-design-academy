import { describe, expect, test } from 'vitest';
import { buildTermIndex, findTerms } from './acronyms';
import { TEST_GLOSSARY } from './test-glossary';

const index = buildTermIndex(TEST_GLOSSARY);
const tokens = (text: string) =>
  findTerms(text, index).map((hit) => ({ token: hit.token, id: hit.entry?.id }));

describe('findTerms', () => {
  test('finds known acronyms with positions', () => {
    const hits = findTerms('DNS then TCP', index);
    expect(hits.map((h) => [h.token, h.start, h.end, h.entry?.id])).toEqual([
      ['DNS', 0, 3, 'dns'],
      ['TCP', 9, 12, 'tcp'],
    ]);
  });

  test('resolves a plural acronym to its singular entry', () => {
    expect(tokens('Two APIs')).toEqual([{ token: 'APIs', id: 'api' }]);
  });

  test('matches acronyms with digits', () => {
    expect(tokens('L4 vs L7')).toEqual([
      { token: 'L4', id: 'l4' },
      { token: 'L7', id: 'l7' },
    ]);
  });

  test('matches mixed-case glossary terms and aliases', () => {
    expect(tokens('use gRPC or WebSockets')).toEqual([
      { token: 'gRPC', id: 'grpc' },
      { token: 'WebSockets', id: 'websocket' },
    ]);
  });

  test('reports unknown acronyms with no entry', () => {
    expect(tokens('the FOO service')).toEqual([{ token: 'FOO', id: undefined }]);
  });

  test('ignores byte units and ID, which are symbols rather than terms to teach', () => {
    expect(tokens('A 16 KB page, 400 KB items, 16 MB documents, 2 GB, 1 TB and shard IDs')).toEqual(
      [],
    );
  });

  test('ignores allowlisted words, single letters and ordinary capitalised words', () => {
    expect(tokens('OK, A or I said Redis and Latency in Q1')).toEqual([]);
  });

  test('splits on slashes', () => {
    expect(tokens('HTTP/2')).toEqual([{ token: 'HTTP', id: 'http' }]);
  });
});

test('RFC requirement keywords quoted verbatim are not acronyms', () => {
  const index = buildTermIndex([]);
  expect(
    findTerms('Clients MUST NOT and SHOULD, MAY, SHALL, REQUIRED, RECOMMENDED, OPTIONAL', index),
  ).toEqual([]);
});
