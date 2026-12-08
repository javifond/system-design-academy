import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import {
  cacheVersion,
  precacheList,
  renderServiceWorker,
  SERVICE_WORKER_FILE,
  withSlashes,
} from '../lib/offline-manifest';

/** Every file under `dir`, as sorted forward-slash paths relative to it. */
export function listFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();
}

export interface WrittenServiceWorker {
  version: string;
  files: number;
  bytes: number;
}

/**
 * Writes `sw.js` into a built site: the template with this build's precache list and a version
 * derived from every file's content (and the template's), so any change makes a new worker.
 */
export async function writeServiceWorker(options: {
  dist: string;
  base: string;
  template: string;
}): Promise<WrittenServiceWorker> {
  const { dist, base } = options;
  const template = await readFile(options.template, 'utf8');
  const files = listFiles(dist).filter((file) => file !== SERVICE_WORKER_FILE);
  const sha = (data: string | Buffer) => createHash('sha256').update(data).digest('hex');

  const entries = await Promise.all(
    files.map(async (path) => ({ path, hash: sha(await readFile(join(dist, path))) })),
  );
  entries.push({ path: SERVICE_WORKER_FILE, hash: sha(template) });
  const version = cacheVersion(entries);
  const precache = precacheList(files, base);

  const offlineUrl = `${withSlashes(base)}offline`;
  if (!precache.includes(offlineUrl)) {
    throw new Error(`The offline page (${offlineUrl}) is missing from the build.`);
  }

  const sizes = await Promise.all(
    files
      .filter((file) => !file.endsWith('.map'))
      .map(async (file) => (await stat(join(dist, file))).size),
  );
  await writeFile(
    join(dist, SERVICE_WORKER_FILE),
    renderServiceWorker(template, { version, base, precache, offlineUrl }),
  );
  return { version, files: precache.length, bytes: sizes.reduce((sum, size) => sum + size, 0) };
}

/** After the build (and after Pagefind has written its index), writes the offline service worker. */
export default function offline(): AstroIntegration {
  let base = '/';
  let root: URL | undefined;
  return {
    name: 'sda-offline',
    hooks: {
      'astro:config:done': ({ config }) => {
        base = config.base;
        root = config.root;
      },
      'astro:build:done': async ({ dir, logger }) => {
        if (!root) throw new Error('astro:config:done did not run');
        const written = await writeServiceWorker({
          dist: fileURLToPath(dir),
          base,
          template: fileURLToPath(new URL('src/offline/sw.js', root)),
        });
        const megabytes = (written.bytes / 1024 / 1024).toFixed(1);
        logger.info(
          `sw.js precaches ${String(written.files)} files (${megabytes} MB) as sda-${written.version}`,
        );
      },
    },
  };
}
