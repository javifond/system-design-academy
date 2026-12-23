import { isDeepStrictEqual } from 'node:util';
import { matcher, type Matcher } from './patterns.ts';

export const CONFIG_PATH = '.agents/kit.config.json';
export const INVARIANTS_DIR = '.agents/invariants/';

/** The check could not run; the message is the reason shown to the user. */
export class CheckError extends Error {
  override name = 'CheckError';
}

export interface Config {
  base: string[];
  isTest: Matcher;
  isGenerated: Matcher;
  isDocs: Matcher;
  isSurface: Matcher;
  isExempt: Matcher;
  skipMaxLines: number;
  largeMinLines: number;
  splitMinLines: number;
  fullRunMinLines: number;
}

export interface Invariant {
  id: string;
  /** The parsed file, for comparing two versions of it. */
  json: Record<string, unknown>;
  active: boolean;
  record: string | undefined;
  applies: { matches: Matcher; contains: string[] | undefined }[];
}

export type Register = ReadonlyMap<string, Invariant>;

function parseObject(text: string, source: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new CheckError(`${source} is not valid JSON`);
  }
  return asObject(value, source);
}

function asObject(value: unknown, source: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new CheckError(`${source} must be an object`);
  }
  return value as Record<string, unknown>;
}

function strings(value: unknown, source: string): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new CheckError(`${source} must be a list of strings`);
  }
  return value;
}

function integer(value: unknown, source: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new CheckError(`${source} must be an integer`);
  }
  return value;
}

function line(value: unknown, source: string): string {
  if (typeof value !== 'string' || value.trim() === '' || /[\r\n]/.test(value)) {
    throw new CheckError(`${source} must be one line of text`);
  }
  return value;
}

function checkSchema(json: Record<string, unknown>, source: string): void {
  if (json['schema'] !== 1) throw new CheckError(`${source}: schema must be 1`);
}

export function parseConfig(text: string, source: string): Config {
  const json = parseObject(text, source);
  checkSchema(json, source);
  const list = (key: string): string[] => strings(json[key], `${source}: ${key}`);
  const tiers = asObject(json['tiers'], `${source}: tiers`);
  const delta = asObject(json['delta'], `${source}: delta`);
  const tier = (key: string): number => integer(tiers[key], `${source}: tiers.${key}`);
  return {
    base: list('base'),
    isTest: matcher(list('tests')),
    isGenerated: matcher(list('generated')),
    isDocs: matcher(list('docs')),
    isSurface: matcher(list('surface')),
    isExempt: matcher(list('exempt')),
    skipMaxLines: tier('skipMaxLines'),
    largeMinLines: tier('largeMinLines'),
    splitMinLines: tier('splitMinLines'),
    fullRunMinLines: integer(delta['fullRunMinLines'], `${source}: delta.fullRunMinLines`),
  };
}

function parseInvariant(path: string, text: string): Invariant {
  const name = /^([a-z][a-z0-9]*)\/([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/.exec(
    path.slice(INVARIANTS_DIR.length),
  );
  if (!name) throw new CheckError(`${path} is not named <area>/<slug>.json`);
  const [, area = '', slug = ''] = name;
  const json = parseObject(text, path);
  checkSchema(json, path);
  const { status, record, applies } = json;
  if (status !== 'active' && status !== 'retired') {
    throw new CheckError(`${path}: status must be active or retired`);
  }
  line(json['must'], `${path}: must`);
  line(json['why'], `${path}: why`);
  if (!Array.isArray(applies)) throw new CheckError(`${path}: applies must be a list`);
  return {
    id: `${area.toUpperCase()}-${slug}`,
    json,
    active: status === 'active',
    record: record === undefined ? undefined : line(record, `${path}: record`),
    applies: applies.map((value: unknown) => {
      const clause = asObject(value, `${path}: applies`);
      const { paths, contains } = clause;
      return {
        matches: matcher(strings(paths, `${path}: applies.paths`)),
        contains:
          contains === undefined ? undefined : strings(contains, `${path}: applies.contains`),
      };
    }),
  };
}

export function parseRegister(paths: readonly string[], read: (path: string) => string): Register {
  const invariants = paths.map((path) => parseInvariant(path, read(path)));
  return new Map(invariants.map((invariant) => [invariant.id, invariant]));
}

/** Whether any clause covers the file, whatever the invariant's status. */
export function covers(invariant: Invariant, path: string, read: () => string): boolean {
  return invariant.applies.some(
    ({ matches, contains }) =>
      matches(path) && (contains === undefined || contains.some((text) => read().includes(text))),
  );
}

/** Tests are proof, not subject, and exempt files are never governed. */
export const governable = (config: Config, path: string): boolean =>
  !config.isTest(path) && !config.isExempt(path);

/** Sorted ids of the active invariants covering the file. */
export function governedBy(
  register: Register,
  config: Config,
  path: string,
  read: () => string,
): string[] {
  if (!governable(config, path)) return [];
  return [...register.values()]
    .filter((invariant) => invariant.active && covers(invariant, path, read))
    .map((invariant) => invariant.id)
    .sort();
}

/** Tags are read only from tests off the governance surface. */
export const holdsTags = (config: Config, path: string): boolean =>
  config.isTest(path) && !config.isSurface(path);

export function tagsIn(text: string): string[] {
  const tags = text.matchAll(/\[inv:([A-Z][A-Z0-9]*-[a-z0-9]+(?:-[a-z0-9]+)*)\]/g);
  return [...new Set([...tags].map(([, id = '']) => id))].sort();
}

export interface RuleEdit {
  id: string;
  change: 'added' | 'removed' | 'must' | 'status' | 'other';
}

export function ruleEdits(base: Register, head: Register): RuleEdit[] {
  const ids = [...new Set([...base.keys(), ...head.keys()])].sort();
  return ids.flatMap((id): RuleEdit[] => {
    const before = base.get(id)?.json;
    const after = head.get(id)?.json;
    if (!before) return [{ id, change: 'added' }];
    if (!after) return [{ id, change: 'removed' }];
    const differs = (key: string): boolean => !isDeepStrictEqual(before[key], after[key]);
    const edits: RuleEdit[] = [];
    if (differs('must')) edits.push({ id, change: 'must' });
    if (differs('status')) edits.push({ id, change: 'status' });
    if (['why', 'record', 'schema'].some(differs)) edits.push({ id, change: 'other' });
    return edits;
  });
}
