import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { changedLines, parsePatch, type PatchFile } from './patch.ts';
import {
  CheckError,
  CONFIG_PATH,
  covers,
  governable,
  governedBy,
  holdsTags,
  INVARIANTS_DIR,
  parseConfig,
  parseRegister,
  ruleEdits,
  tagsIn,
  type Config,
  type Register,
  type RuleEdit,
} from './register.ts';
import { fields, git, headConfig, headFiles, headRegister, readDisk } from './repo.ts';

export const SPEC_VERSION = 1;

export interface RangeOptions {
  root: string;
  base?: string;
  since?: string;
  patchOut?: string;
}

type Status = 'added' | 'modified' | 'deleted' | 'renamed';

export interface ChangedFile {
  path: string;
  status: Status;
  added: number;
  removed: number;
  generated: boolean;
  docs: boolean;
  surface: boolean;
  test: boolean;
  governedBy: string[];
  wasGovernedBy: string[];
}

export interface TaggedTest {
  path: string;
  ids: string[];
}

export interface RangeReport {
  spec: number;
  base: string;
  mergeBase: string;
  tree: string;
  lines: number;
  tier: 'split' | 'T2' | 'skip' | 'T1';
  reasons: string[];
  files: ChangedFile[];
  invariants: {
    unproven: string[];
    orphans: string[];
    brokenRecords: string[];
    unknownTags: { path: string; id: string }[];
    ruleEdits: RuleEdit[];
    scopeEdits: { id: string; gained: number; lost: number }[];
  };
  leftGovernance: { path: string; ids: string[]; deleted: boolean }[];
  taggedTestsChanged: TaggedTest[];
  coverage: { path: string; ids: string[]; taggedInDiff: string[] }[];
  delta?: {
    class: 'identical' | 'generated' | 'governed' | 'outside' | 'small';
    lines: number;
    files: string[];
  };
}

interface Change {
  status: Status;
  path: string;
  /** The path at the merge-base: differs from `path` for a rename, absent for an added file. */
  from: string | undefined;
}

const union = (...lists: string[][]): string[] => [...new Set(lists.flat())].sort();

function resolveBase(root: string, wanted: string | undefined, config: Config): [string, string] {
  for (const ref of wanted === undefined ? config.base : [wanted]) {
    try {
      const args = ['rev-parse', '--verify', '--quiet', '--end-of-options', `${ref}^{commit}`];
      return [ref, git(root, args).toString().trim()];
    } catch {
      // Try the next one.
    }
  }
  throw new CheckError(`base does not resolve: ${wanted ?? config.base.join(', ')}`);
}

/** Reads the repository as of the merge-base. */
function baseReader(root: string, mergeBase: string) {
  const list = (path: string): string[] =>
    fields(git(root, ['ls-tree', '-r', '-z', '--name-only', mergeBase, '--', path]));
  const read = (path: string): string => {
    try {
      return git(root, ['cat-file', 'blob', `${mergeBase}:./${path}`]).toString();
    } catch {
      return ''; // A submodule has no text.
    }
  };
  return { list, read };
}

/**
 * The head files as a git tree, built with a temporary index and object folder so that neither the
 * real index nor the repository's objects change. `env` lets later git calls read the tree.
 */
function headTree(root: string, temp: string): { tree: string; env: NodeJS.ProcessEnv } {
  const real = (name: string): string =>
    resolve(root, git(root, ['rev-parse', '--git-path', name]).toString().trim());
  const index = join(temp, 'index');
  const objects = join(temp, 'objects');
  mkdirSync(objects);
  if (existsSync(real('index'))) copyFileSync(real('index'), index);
  const env = {
    GIT_INDEX_FILE: index,
    GIT_OBJECT_DIRECTORY: objects,
    GIT_ALTERNATE_OBJECT_DIRECTORIES: real('objects'),
  };
  git(root, ['add', '-A', '--', '.'], env);
  return { tree: git(root, ['write-tree'], env).toString().trim(), env };
}

function parseChanges(output: Buffer): Change[] {
  const parts = fields(output);
  const changes: Change[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const code = parts[i]?.charAt(0) ?? '';
    const first = parts[(i += 1)] ?? '';
    if (code === 'R') changes.push({ status: 'renamed', from: first, path: parts[(i += 1)] ?? '' });
    else if (code === 'A') changes.push({ status: 'added', from: undefined, path: first });
    else changes.push({ status: code === 'D' ? 'deleted' : 'modified', from: first, path: first });
  }
  return changes;
}

/** Added and removed line counts by path; a binary file counts none. */
function parseCounts(output: Buffer): Map<string, [added: number, removed: number]> {
  const parts = fields(output);
  const counts = new Map<string, [number, number]>();
  for (let i = 0; i < parts.length; i += 1) {
    const [added, removed, ...rest] = (parts[i] ?? '').split('\t');
    let path = rest.join('\t');
    // A rename leaves the path empty and puts the old and new ones in the next two fields.
    if (path === '') path = parts[(i += 2)] ?? '';
    counts.set(path, [Number(added) || 0, Number(removed) || 0]);
  }
  return counts;
}

function invariantReport(
  root: string,
  config: Config,
  files: readonly string[],
  base: Register,
  head: Register,
): RangeReport['invariants'] {
  const tags = files
    .filter((path) => holdsTags(config, path))
    .flatMap((path) => tagsIn(readDisk(root, path)).map((id) => ({ path, id })));
  const tagged = new Set(tags.map(({ id }) => id));
  const subjects = files.filter((path) => governable(config, path));
  const covered = (register: Register, id: string): Set<string> => {
    const invariant = register.get(id);
    return new Set(
      invariant && subjects.filter((path) => covers(invariant, path, () => readDisk(root, path))),
    );
  };
  const all = [...head.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
  const active = all.filter((invariant) => invariant.active).map((invariant) => invariant.id);
  const known = new Set(files);
  return {
    unproven: active.filter((id) => !tagged.has(id)),
    orphans: active.filter((id) => covered(head, id).size === 0),
    brokenRecords: all
      .filter(({ record }) => record !== undefined && !known.has(record))
      .map(({ id }) => id),
    unknownTags: tags.filter(({ id }) => head.get(id)?.active !== true),
    ruleEdits: ruleEdits(base, head),
    scopeEdits: all
      .filter(({ id, json }) => {
        const before = base.get(id);
        return before && !isDeepStrictEqual(before.json['applies'], json['applies']);
      })
      .map(({ id }) => {
        const before = covered(base, id);
        const after = covered(head, id);
        return { id, gained: after.difference(before).size, lost: before.difference(after).size };
      }),
  };
}

/** Why one file alone makes the change T2. */
function fileReasons(file: ChangedFile, from: string | undefined, tagged: boolean): string[] {
  const { path } = file;
  const reasons: string[] = [];
  if (file.governedBy.length > 0 || file.wasGovernedBy.length > 0)
    reasons.push(`governed: ${path}`);
  if ([path, from].some((name) => name?.startsWith(INVARIANTS_DIR))) {
    reasons.push(`invariant: ${path}`);
  }
  if (tagged) reasons.push(`tagged-test: ${path}`);
  if (file.surface) reasons.push(`surface: ${path}`);
  return reasons;
}

function tierOf(
  config: Config,
  files: readonly ChangedFile[],
  lines: number,
  strong: readonly string[],
): Pick<RangeReport, 'tier' | 'reasons'> {
  if (lines >= config.splitMinLines) return { tier: 'split', reasons: [`split: ${String(lines)}`] };
  const reasons = [...strong];
  if (lines >= config.largeMinLines) reasons.push(`size: ${String(lines)}`);
  if (reasons.length > 0) return { tier: 'T2', reasons };
  if (files.length === 0) return { tier: 'skip', reasons: ['no-changes'] };
  const written = files.filter((file) => !file.generated);
  if (written.length === 0) return { tier: 'skip', reasons: ['generated-only'] };
  if (written.every((file) => file.docs) && lines <= config.skipMaxLines) {
    return { tier: 'skip', reasons: ['docs-only'] };
  }
  return { tier: 'T1', reasons: ['default'] };
}

function readSince(path: string): PatchFile[] {
  try {
    return parsePatch(readFileSync(path, 'latin1'));
  } catch (error) {
    throw new CheckError(`cannot read ${path}: ${error instanceof Error ? error.message : ''}`);
  }
}

function deltaOf(
  config: Config,
  earlier: readonly PatchFile[],
  current: readonly PatchFile[],
  strong: (path: string) => boolean,
): NonNullable<RangeReport['delta']> {
  const before = new Map(earlier.map((file) => [file.path, file]));
  const after = new Map(current.map((file) => [file.path, file]));
  const files = union([...before.keys()], [...after.keys()]).filter((path) => {
    const a = before.get(path);
    const b = after.get(path);
    return a?.meta !== b?.meta || !a || !b || changedLines(a, b) > 0;
  });
  const lines = files
    .filter((path) => !config.isGenerated(path))
    .reduce((total, path) => total + changedLines(before.get(path), after.get(path)), 0);
  const kind = (): NonNullable<RangeReport['delta']>['class'] => {
    if (files.length === 0) return 'identical';
    if (files.every(config.isGenerated)) return 'generated';
    if (files.some(strong)) return 'governed';
    if (files.some((path) => !before.has(path)) || lines >= config.fullRunMinLines) {
      return 'outside';
    }
    return 'small';
  };
  return { class: kind(), lines, files };
}

function examine(options: RangeOptions, temp: string): RangeReport {
  const { root } = options;
  const earlier = options.since === undefined ? undefined : readSince(options.since);
  const diskConfig = headConfig(root);
  const [base, baseCommit] = resolveBase(root, options.base, diskConfig);
  const mergeBase = git(root, ['merge-base', baseCommit, 'HEAD']).toString().trim();
  const atBase = baseReader(root, mergeBase);

  // Judged by the merge-base's config, so a change cannot loosen its own thresholds.
  const trusted = atBase.list(CONFIG_PATH).length > 0;
  const config = trusted
    ? parseConfig(atBase.read(CONFIG_PATH), `${CONFIG_PATH} at the merge-base`)
    : diskConfig;
  const baseRegister = parseRegister(atBase.list(INVARIANTS_DIR), atBase.read);
  const register = headRegister(root);

  // Files under a nested root belong to that root.
  const everything = headFiles(root, '.');
  const nested = everything
    .filter((path) => path.endsWith(`/${CONFIG_PATH}`))
    .map((path) => path.slice(0, -CONFIG_PATH.length));
  const files = everything.filter((path) => !nested.some((folder) => path.startsWith(folder)));

  const { tree, env } = headTree(root, temp);
  const diff = (...args: string[]): Buffer =>
    git(
      root,
      [
        ...['diff', '-M', '--relative', '--no-color', '--no-ext-diff', '--no-textconv'],
        ...['--diff-algorithm=default', '-U3', '--inter-hunk-context=0', '-O/dev/null'],
        ...['--src-prefix=a/', '--dst-prefix=b/', ...args, mergeBase, tree, '--', '.'],
        ...nested.map((folder) => `:(exclude,literal)${folder.slice(0, -1)}`),
      ],
      env,
    );
  const changes = parseChanges(diff('--name-status', '-z'));
  const counts = parseCounts(diff('--numstat', '-z'));
  const slice = diff('--binary').toString('latin1');

  const onDisk = (path: string) => (): string => readDisk(root, path);
  const before = (path: string) => (): string => atBase.read(path);
  const changed = changes.map(({ status, path, from }): ChangedFile => {
    const [added, removed] = counts.get(path) ?? [0, 0];
    const arrived = status === 'added' || status === 'renamed';
    return {
      path,
      status,
      added,
      removed,
      generated: config.isGenerated(path),
      docs: config.isDocs(path),
      surface: config.isSurface(path),
      test: config.isTest(path),
      governedBy: status === 'deleted' ? [] : governedBy(register, config, path, onDisk(path)),
      wasGovernedBy: union(
        from === undefined ? [] : governedBy(baseRegister, config, from, before(from)),
        arrived ? governedBy(baseRegister, config, path, onDisk(path)) : [],
      ),
    };
  });
  const taggedTestsChanged = changes
    .map(({ status, path, from }) => ({
      path,
      ids: union(
        from !== undefined && holdsTags(config, from) ? tagsIn(atBase.read(from)) : [],
        status !== 'deleted' && holdsTags(config, path) ? tagsIn(readDisk(root, path)) : [],
      ),
    }))
    .filter(({ ids }) => ids.length > 0);

  const taggedPaths = new Set(taggedTestsChanged.map(({ path }) => path));
  const taggedIds = new Set(taggedTestsChanged.flatMap(({ ids }) => ids));
  const reasonsByPath = new Map(
    changed.map((file, i) => [
      file.path,
      fileReasons(file, changes[i]?.from, taggedPaths.has(file.path)),
    ]),
  );
  const lines = changed
    .filter((file) => !file.generated)
    .reduce((total, file) => total + file.added + file.removed, 0);
  const { tier, reasons } = tierOf(config, changed, lines, [...reasonsByPath.values()].flat());

  const report: RangeReport = {
    spec: SPEC_VERSION,
    base,
    mergeBase,
    tree: git(root, ['rev-parse', `${tree}:./`], env)
      .toString()
      .trim(),
    lines,
    tier,
    reasons: trusted ? reasons : [...reasons, 'config-from-head'],
    files: changed,
    invariants: invariantReport(root, config, files, baseRegister, register),
    leftGovernance: changed
      .filter((file) => file.wasGovernedBy.length > 0 && file.governedBy.length === 0)
      .map(({ path, wasGovernedBy: ids, status }) => ({
        path,
        ids,
        deleted: status === 'deleted',
      })),
    taggedTestsChanged,
    coverage: changed
      .filter((file) => file.governedBy.length > 0)
      .map(({ path, governedBy: ids }) => ({
        path,
        ids,
        taggedInDiff: ids.filter((id) => taggedIds.has(id)),
      })),
  };

  const sections = parsePatch(slice);
  if (earlier) {
    // A file that has left the slice since is judged by what it is at the merge-base now.
    const wasStrong = (path: string): boolean =>
      config.isSurface(path) ||
      path.startsWith(INVARIANTS_DIR) ||
      (holdsTags(config, path) && tagsIn(atBase.read(path)).length > 0) ||
      [register, baseRegister].some((r) => governedBy(r, config, path, before(path)).length > 0);
    report.delta = deltaOf(config, earlier, sections, (path) => {
      const current = reasonsByPath.get(path);
      return current ? current.length > 0 : wasStrong(path);
    });
  }
  if (options.patchOut !== undefined) {
    const kept = sections.filter((section) => !config.isGenerated(section.path));
    mkdirSync(options.patchOut, { recursive: true });
    writeFileSync(join(options.patchOut, 'slice.patch'), slice, 'latin1');
    writeFileSync(
      join(options.patchOut, 'diff.patch'),
      kept.map((section) => section.text).join(''),
      'latin1',
    );
  }
  return report;
}

export function range(options: RangeOptions): RangeReport {
  const temp = mkdtempSync(join(tmpdir(), 'governance-range-'));
  try {
    return examine(options, temp);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
