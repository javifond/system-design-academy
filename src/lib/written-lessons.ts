// Keys only (not eager): tells layout and pages which curriculum lessons have content yet.
const files = import.meta.glob('../content/lessons/*/*.mdx');

export const WRITTEN_SLUGS: readonly string[] = Object.keys(files)
  .map((path) => /([^/]+)\.mdx$/.exec(path)?.[1]?.replace(/^\d+-/, ''))
  .filter((slug): slug is string => slug !== undefined);

export function isWritten(slug: string): boolean {
  return WRITTEN_SLUGS.includes(slug);
}
