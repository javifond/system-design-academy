import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  CheckError,
  CONFIG_PATH,
  INVARIANTS_DIR,
  parseConfig,
  parseRegister,
  type Config,
  type Register,
} from './register.ts';

/** Fixed output whatever the user's git configuration says. */
const STABLE = ['core.quotePath=false', 'diff.suppressBlankEmpty=false', 'core.fsmonitor=false'];

/**
 * Inside a hook git exports GIT_DIR, GIT_INDEX_FILE and others, which would redirect calls made
 * for another folder. Callers that want one of them back pass it in `env`.
 */
const cleanEnv = (): NodeJS.ProcessEnv =>
  Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.startsWith('GIT_') || key.startsWith('GIT_CONFIG'),
    ),
  );

export function git(cwd: string, args: readonly string[], env: NodeJS.ProcessEnv = {}): Buffer {
  const result = spawnSync('git', [...STABLE.flatMap((value) => ['-c', value]), ...args], {
    cwd,
    env: { ...cleanEnv(), ...env },
    maxBuffer: 2 ** 30,
  });
  if (result.error) throw new CheckError(`git ${args[0] ?? ''}: ${result.error.message}`);
  if (result.status !== 0) {
    const reason = result.stderr.toString().trim().split('\n').at(-1) ?? '';
    throw new CheckError(`git ${args[0] ?? ''} failed: ${reason}`);
  }
  return result.stdout;
}

/** Output of a git command run with `-z`. */
export const fields = (output: Buffer): string[] => {
  const parts = output.toString().split('\0');
  parts.pop();
  return parts;
};

/** The nearest folder at or above `from` that holds a config. */
export function findRoot(from: string): string | undefined {
  let folder = resolve(from);
  for (;;) {
    if (existsSync(join(folder, CONFIG_PATH))) return folder;
    const parent = dirname(folder);
    if (parent === folder) return undefined;
    folder = parent;
  }
}

/** A file's text on disk: a link is its target, as git stores it; nothing there reads as empty. */
export function readDisk(root: string, path: string): string {
  const target = join(root, path);
  const stat = lstatSync(target, { throwIfNoEntry: false });
  if (stat?.isSymbolicLink()) return readlinkSync(target);
  return stat?.isFile() ? readFileSync(target, 'utf8') : '';
}

/** Tracked and untracked, non-ignored files on disk, relative to the root. */
export function headFiles(root: string, ...pathspec: string[]): string[] {
  const args = ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--deduplicate'];
  return fields(git(root, [...args, '--', ...pathspec]))
    .filter((path) => lstatSync(join(root, path), { throwIfNoEntry: false }) !== undefined)
    .sort();
}

export const headConfig = (root: string): Config =>
  parseConfig(readFileSync(join(root, CONFIG_PATH), 'utf8'), CONFIG_PATH);

export const headRegister = (root: string): Register =>
  parseRegister(headFiles(root, INVARIANTS_DIR), (path) => readDisk(root, path));
