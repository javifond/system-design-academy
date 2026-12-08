export const OPEN_SEARCH_EVENT = 'sda:open-search';

/** Meta+K (macOS) or Ctrl+K (elsewhere), any case, without Alt. */
export function isSearchShortcut(
  e: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey'>,
): boolean {
  return e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey;
}
