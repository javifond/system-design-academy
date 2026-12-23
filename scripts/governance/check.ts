// The governance check of agent-harness-kit, as specified in .agents/kit/harness/SPEC.md:
//   node scripts/governance/check.ts hook <path> | hook --payload
//   node scripts/governance/check.ts staged
//   node scripts/governance/check.ts range [<base>] [--since <patch>] [--patch-out <dir>]
//                                          [--root <dir>] [--strict]
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { range, SPEC_VERSION, type RangeOptions } from './range.ts';
import {
  CheckError,
  CONFIG_PATH,
  governedBy,
  holdsTags,
  INVARIANTS_DIR,
  tagsIn,
} from './register.ts';
import { fields, findRoot, git, headConfig, headRegister, readDisk } from './repo.ts';

const reasonOf = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error)).replace(/\s*\n\s*/g, ' ');

const couldNotRun = (error: unknown): string =>
  `governance check could not run: ${reasonOf(error)}`;

function rootFromHere(): string {
  const root = findRoot(process.cwd());
  if (root === undefined) throw new CheckError(`no ${CONFIG_PATH} here or in a folder above`);
  return root;
}

/** The edited file's path from the JSON Claude Code sends to a hook. */
function payloadPath(): string {
  const payload = JSON.parse(readFileSync(0, 'utf8')) as {
    tool_input?: { file_path?: unknown };
  } | null;
  const path = payload?.tool_input?.file_path;
  if (typeof path !== 'string') throw new CheckError('the payload has no tool_input.file_path');
  return path;
}

function hookLine(args: readonly string[], payload: boolean): string | undefined {
  const [given] = args;
  if (args.length !== 1 || given === undefined) {
    throw new CheckError('usage: hook <path> | hook --payload');
  }
  const path = resolve(payload ? payloadPath() : given);
  const root = findRoot(dirname(path));
  if (root === undefined) return undefined;
  const name = relative(root, path).split(sep).join('/');
  const ids = governedBy(headRegister(root), headConfig(root), name, () => readDisk(root, name));
  if (ids.length === 0) return undefined;
  return `governed by ${ids.join(', ')}: read their statements in ${INVARIANTS_DIR} before changing behaviour`;
}

function hook(args: readonly string[]): void {
  const payload = args[0] === '--payload';
  let line: string | undefined;
  try {
    line = hookLine(args, payload);
  } catch (error) {
    line = couldNotRun(error);
  }
  if (line === undefined) return;
  const envelope = {
    hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: line },
  };
  console.log(payload ? JSON.stringify(envelope) : line);
}

function stagedReport(args: readonly string[]): string[] {
  if (args.length > 0) throw new CheckError('usage: staged');
  const root = rootFromHere();
  const config = headConfig(root);
  const register = headRegister(root);
  // `git commit <paths>` hands its hook a temporary index.
  const index = process.env['GIT_INDEX_FILE'];
  const paths = fields(
    git(
      root,
      ['diff', '--cached', '--name-only', '--no-renames', '--relative', '-z'],
      index === undefined ? {} : { GIT_INDEX_FILE: resolve(index) },
    ),
  ).filter((path) => findRoot(dirname(join(root, path))) === root);
  const withIds = (find: (path: string) => string[]): string[] =>
    paths.flatMap((path) => {
      const ids = find(path);
      return ids.length > 0 ? [`  ${path}: ${ids.join(', ')}`] : [];
    });
  const sections: [string, string[]][] = [
    [
      'governed:',
      withIds((path) => governedBy(register, config, path, () => readDisk(root, path))),
    ],
    [
      'invariants changed:',
      paths.filter((path) => path.startsWith(INVARIANTS_DIR)).map((path) => `  ${path}`),
    ],
    [
      'tagged tests changed:',
      withIds((path) => (holdsTags(config, path) ? tagsIn(readDisk(root, path)) : [])),
    ],
  ];
  return sections.flatMap(([title, entries]) => (entries.length > 0 ? [title, ...entries] : []));
}

function staged(args: readonly string[]): void {
  try {
    for (const line of stagedReport(args)) console.log(line);
  } catch (error) {
    console.log(couldNotRun(error));
  }
}

class UsageError extends Error {}

function rangeArgs(args: readonly string[]) {
  try {
    const { values, positionals } = parseArgs({
      args: [...args],
      allowPositionals: true,
      options: {
        since: { type: 'string' },
        'patch-out': { type: 'string' },
        root: { type: 'string' },
        strict: { type: 'boolean', default: false },
      },
    });
    if (positionals.length > 1) throw new Error('range takes at most one base');
    return { ...values, base: positionals[0] };
  } catch (error) {
    throw new UsageError(reasonOf(error));
  }
}

function runRange(args: readonly string[]): number {
  const { base, since, root, strict, 'patch-out': patchOut } = rangeArgs(args);
  const options: RangeOptions = { root: root === undefined ? rootFromHere() : resolve(root) };
  if (!existsSync(join(options.root, CONFIG_PATH))) {
    throw new CheckError(`no ${CONFIG_PATH} in ${options.root}`);
  }
  if (base !== undefined) options.base = base;
  if (since !== undefined) options.since = resolve(since);
  if (patchOut !== undefined) options.patchOut = resolve(patchOut);
  const report = range(options);
  console.log(JSON.stringify(report, null, 2));
  return strict && report.invariants.unproven.length > 0 ? 3 : 0;
}

function main([mode, ...args]: readonly string[]): number {
  if (mode === '--version') console.log(SPEC_VERSION);
  else if (mode === 'hook') hook(args);
  else if (mode === 'staged') staged(args);
  else if (mode === 'range') return runRange(args);
  else throw new UsageError('usage: check.ts hook <path> | staged | range [<base>] | --version');
  return 0;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(reasonOf(error));
  process.exitCode = error instanceof UsageError ? 2 : 1;
}
