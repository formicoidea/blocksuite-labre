import {
  type ChromeWording,
  THREAD_DISCUSS,
} from '@labre/affine-shared/services';

// Declared in the shared seam so a database row menu offers the same key.
export { THREAD_DISCUSS };

/** Every wording this package declares, in the order it renders them. */
export const THREAD_MARKS_WORDINGS: readonly ChromeWording[] = [THREAD_DISCUSS];
