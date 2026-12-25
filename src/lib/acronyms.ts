import type { GlossaryEntry } from '../data/schemas';

// Requirement keywords that standards write in capitals (RFC 2119), kept when quoting a standard verbatim.
const RFC_KEYWORDS = [
  'MUST',
  'NOT',
  'REQUIRED',
  'SHALL',
  'SHOULD',
  'RECOMMENDED',
  'MAY',
  'OPTIONAL',
];

/** Capitalised tokens that are not acronyms and need no glossary entry. */
// Byte units and ID are symbols every reader knows, not terms to teach, so they need no glossary entry.
const SYMBOLS = ['KB', 'MB', 'GB', 'TB', 'ID'];

/** The two halves of the name ATT&CK, which the token pattern splits at the ampersand. */
const SPLIT_NAMES = ['ATT', 'CK'];

export const ACRONYM_ALLOWLIST: ReadonlySet<string> = new Set([
  'OK',
  'Q1',
  'Q2',
  'Q3',
  'TODO',
  ...SYMBOLS,
  ...SPLIT_NAMES,
  ...RFC_KEYWORDS,
]);

export interface TermIndex {
  lookup(token: string): GlossaryEntry | undefined;
}

export interface TermHit {
  token: string;
  start: number;
  end: number;
  /** undefined = an acronym with no glossary entry. */
  entry: GlossaryEntry | undefined;
}

const ACRONYM = /^[A-Z][A-Z0-9]+$/;
const MIXED_CASE = /^.+[A-Z]/; // an uppercase letter after the first character: gRPC, WebSocket
const TOKEN = /[A-Za-z0-9]+/g;

export function buildTermIndex(glossary: readonly GlossaryEntry[]): TermIndex {
  const map = new Map<string, GlossaryEntry>();
  for (const entry of glossary) {
    for (const key of [entry.term, ...entry.aliases]) map.set(key, entry);
  }
  return { lookup: (token) => map.get(token) };
}

function singular(token: string): string | undefined {
  if (!token.endsWith('s')) return undefined;
  const base = token.slice(0, -1);
  return ACRONYM.test(base) ? base : undefined;
}

/**
 * Finds glossary terms and unknown acronyms in plain text. Only acronym-shaped (DNS, L4, APIs) and
 * mixed-case (gRPC) tokens are considered, so ordinary capitalised words never match.
 */
export function findTerms(
  text: string,
  index: TermIndex,
  allowlist: ReadonlySet<string> = ACRONYM_ALLOWLIST,
): TermHit[] {
  const hits: TermHit[] = [];
  for (const match of text.matchAll(TOKEN)) {
    const token = match[0];
    const start = match.index;
    const base = singular(token);
    const candidate = base ?? token;
    const acronymShaped = ACRONYM.test(candidate);
    if (!acronymShaped && !MIXED_CASE.test(token)) continue;
    if (allowlist.has(candidate)) continue;
    const entry = index.lookup(token) ?? (base ? index.lookup(base) : undefined);
    if (entry || acronymShaped) hits.push({ token, start, end: start + token.length, entry });
  }
  return hits;
}
