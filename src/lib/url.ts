/** Base-aware internal link. Never hard-code a root-relative path; deploy target may use a sub-path. */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL;
  return `${base}/${path}`.replace(/\/{2,}/g, '/');
}
