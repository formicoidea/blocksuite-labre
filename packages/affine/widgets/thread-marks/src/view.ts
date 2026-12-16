import {
  type ViewExtensionContext,
  ViewExtensionProvider,
} from '@labre/affine-ext-loader';
import { CommandExtension } from '@labre/std';

import { effects } from './effects.js';
import {
  featuredCommands,
  featureToolbarExtensions,
} from './featured-toolbar.js';
import { featuredMarksWidget, threadMarksWidget } from './index.js';
import { threadDiscussToolbarExtensions } from './toolbar.js';

/**
 * The "has a thread" seam's view side (ADR 0038): the marks widget and the
 * "Discuss" toolbar module, in both views. Registered unconditionally: the
 * seam, not a flag, decides whether anything shows (no flag gates a
 * discussion, labre P5).
 *
 * The "Mise en avant" seam's view side rides along (labre lot C, P6): its
 * marks, its toolbar entry and its command. Same rule: `FeaturedExtension`,
 * not a flag, decides; it is the thread's sibling (its event lands in the
 * document's thread), so one extension carries both.
 */
export class ThreadMarksViewExtension extends ViewExtensionProvider {
  override name = 'affine-thread-marks-widget';

  override effect() {
    super.effect();
    effects();
  }

  override setup(context: ViewExtensionContext) {
    super.setup(context);
    context.register(threadMarksWidget);
    context.register(threadDiscussToolbarExtensions);
    context.register(featuredMarksWidget);
    context.register(featureToolbarExtensions);
    context.register(CommandExtension(featuredCommands));
  }
}
