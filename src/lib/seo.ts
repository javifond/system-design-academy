import { normalisePath } from './offline-manifest';

export const SITE_NAME = 'System Design Academy';

/** About what a search result shows before it cuts a title. A convention, not a limit Google states. */
export const TITLE_LIMIT = 60;

/** The `<title>` of a page: with the site's name when both fit, else the title alone. */
export function pageTitle(title: string): string {
  if (title === SITE_NAME) return title;
  const full = `${title} | ${SITE_NAME}`;
  return full.length <= TITLE_LIMIT ? full : title;
}

/**
 * The one address of a page. The host answers `/x` and `/x/` alike, so each page names the one
 * that search engines should keep: without the slash, as the site's own links are.
 */
export function canonicalUrl(pathname: string, site: URL | undefined, base = '/'): string {
  if (!site) throw new Error('Set `site` in astro.config.ts: canonical addresses need it.');
  return new URL(normalisePath(pathname, base), site).href;
}
