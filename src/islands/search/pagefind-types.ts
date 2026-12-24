/** The subset of the Pagefind JS API this site uses (https://pagefind.app/docs/api/). */
export interface PagefindSubResult {
  title: string;
  url: string;
  excerpt: string;
}

export interface PagefindResultData {
  url: string;
  excerpt: string;
  meta: { title?: string; type?: string; course?: string };
  sub_results: PagefindSubResult[];
}

export interface PagefindSearch {
  results: { id: string; data: () => Promise<PagefindResultData> }[];
}

export interface PagefindApi {
  init: () => Promise<void>;
  /** Resolves to null when a newer search superseded this one. */
  debouncedSearch: (
    term: string,
    options?: object,
    debounceMs?: number,
  ) => Promise<PagefindSearch | null>;
}
