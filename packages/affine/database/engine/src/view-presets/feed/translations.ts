import type { ChromeWording } from '@labre/affine-shared/services';

/**
 * The feed view's own wordings (Dashboard V3, lot E). Gathered in
 * {@link FEED_WORDINGS} for the engine's catalogue; opening a post, its
 * menu and "Discuss" reuse the wordings every preset shares.
 */

export const VIEW_NAME_FEED: ChromeWording = [
  'com.labre.data-view.view.default-name.feed',
  'Feed View',
];

/** The toggle under an excerpt, folded. */
export const FEED_SHOW_MORE: ChromeWording = [
  'com.labre.data-view.feed.show-more',
  'Show more',
];

/** The same toggle, unfolded. */
export const FEED_SHOW_LESS: ChromeWording = [
  'com.labre.data-view.feed.show-less',
  'Show less',
];

/** Under the last post drawn, while more remain. */
export const FEED_LOAD_MORE: ChromeWording = [
  'com.labre.data-view.feed.load-more',
  'Load more',
];

/** The accessible name of the feed itself, for a screen reader. */
export const FEED_LABEL: ChromeWording = [
  'com.labre.data-view.feed.label',
  'Feed',
];

/** A view whose filter, or whose source, leaves no post. */
export const FEED_EMPTY: ChromeWording = [
  'com.labre.data-view.feed.empty',
  'No pages to show',
];

export const FEED_WORDINGS: readonly ChromeWording[] = [
  VIEW_NAME_FEED,
  FEED_SHOW_MORE,
  FEED_SHOW_LESS,
  FEED_LOAD_MORE,
  FEED_LABEL,
  FEED_EMPTY,
];
