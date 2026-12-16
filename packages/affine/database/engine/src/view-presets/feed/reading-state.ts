import { signal } from '@preact/signals-core';

/** Posts drawn at first, and added by each "Load more". */
export const FEED_PAGE_SIZE = 20;

/**
 * Where one reader stands in one feed view: how many posts are drawn, which
 * are unfolded, and the post they left from to read a page whole. Kept in
 * memory for the session, keyed by view id, so a reader who opens a page and
 * comes back finds the feed as they left it (lot E, "revenir à la position
 * de lecture"). Never stored and never sent: no read receipt, no count of
 * views (PO decision 1 of the V3 PRD).
 *
 * ponytail: one entry per feed view visited in the session, never evicted; a
 * session visits few feeds. Cap it with an LRU if a host keeps one editor
 * open for days over many bases.
 */
export class FeedReadingState {
  /** How many posts are drawn: grows by a page, never shrinks while mounted. */
  readonly shown$ = signal(FEED_PAGE_SIZE);

  readonly expanded$ = signal<ReadonlySet<string>>(new Set());

  /** The post a page was opened from, consumed once by the next mount. */
  anchor: string | undefined;

  toggle(rowId: string): boolean {
    const next = new Set(this.expanded$.peek());
    const expanded = !next.delete(rowId);
    if (expanded) next.add(rowId);
    this.expanded$.value = next;
    return expanded;
  }

  showMore(total: number) {
    this.shown$.value = Math.min(total, this.shown$.peek() + FEED_PAGE_SIZE);
  }

  /** Draws at least up to `index`, so a returning reader finds their post. */
  reveal(index: number) {
    if (index >= this.shown$.peek()) this.shown$.value = index + 1;
  }

  takeAnchor(): string | undefined {
    const anchor = this.anchor;
    this.anchor = undefined;
    return anchor;
  }
}

const states = new Map<string, FeedReadingState>();

export function feedReadingState(viewId: string): FeedReadingState {
  const existing = states.get(viewId);
  if (existing) return existing;
  const created = new FeedReadingState();
  states.set(viewId, created);
  return created;
}

/** For tests: forget every reader's place. */
export function resetFeedReadingStates() {
  states.clear();
}
