import {
  type ChromeWording,
  FEATURED_FEATURE,
  FEATURED_MARK,
  FEATURED_UNFEATURE,
  THREAD_DISCUSS,
} from '@labre/affine-shared/services';

// Declared in the shared seams so a database row menu offers the same keys.
export { FEATURED_FEATURE, FEATURED_MARK, FEATURED_UNFEATURE, THREAD_DISCUSS };

/** Every wording this package declares, in the order it renders them. */
export const THREAD_MARKS_WORDINGS: readonly ChromeWording[] = [
  THREAD_DISCUSS,
  FEATURED_FEATURE,
  FEATURED_UNFEATURE,
  FEATURED_MARK,
];
