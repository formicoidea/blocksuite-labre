/** Ordered, append-only keys on single-select options (ADR 0068). */
export const SELECT_OPTION_GROUPS = ['todo', 'doing', 'done'] as const;
export type SelectOptionGroup = (typeof SELECT_OPTION_GROUPS)[number];
