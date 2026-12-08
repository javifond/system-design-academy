// Plain values shared by the content schemas (build time) and the progress store (every page).
// Kept free of zod so importing them does not pull the content schemas into page scripts.

/** Quiz question 1 option ids. */
export const OPTION_IDS = ['A', 'B', 'C', 'D'] as const;

/** Every mock interview runs for this many minutes. */
export const MOCK_TOTAL_MINUTES = 45;
