/**
 * The "Mise en avant" seam on a canvas frame (labre lot C, plan P6); the
 * blocks side is held by `featured.unit.spec.ts` in the thread-marks widget.
 *
 * ## What it would have caught
 *
 * - A frame target still drawn, revealed or excerpted once its id is no
 *   longer a frame (C5: a removed target stops being shown).
 * - A frame's key colliding with a block's of the same id.
 * - A frame excerpt that is not its live title.
 */
import { FrameBlockModel } from '@labre/affine-model';
import { describe, expect, it } from 'vitest';

import {
  featuredExcerpt,
  featuredKey,
  featuredTargetMode,
  resolveFeaturedTarget,
} from '../../services/featured-service.js';

/** A frame model without a store: `id` and `props` are getters there. */
const frame = (id: string, title: string) =>
  Object.defineProperties(Object.create(FrameBlockModel.prototype), {
    id: { value: id },
    props: { value: { title: { toString: () => title } } },
  }) as FrameBlockModel;

const storeOf = (models: Record<string, unknown>) => ({
  getModelById: (id: string) => (models[id] ?? null) as never,
});

describe('a featured frame', () => {
  const target = { kind: 'frame', frameId: 'f1' } as const;

  it('resolves only while its id is a frame', () => {
    expect(
      resolveFeaturedTarget(storeOf({ f1: frame('f1', 'Plan') }), target)
    ).toBe(target);
    expect(
      resolveFeaturedTarget(storeOf({ f1: { id: 'f1' } }), target)
    ).toBeNull();
    expect(resolveFeaturedTarget(storeOf({}), target)).toBeNull();
  });

  it('reads as its live title, and as nothing once gone', () => {
    expect(
      featuredExcerpt(storeOf({ f1: frame('f1', '  Release   plan ') }), target)
    ).toBe('Release plan');
    expect(featuredExcerpt(storeOf({}), target)).toBe('');
  });

  it('has a key of its own and lives on the canvas', () => {
    expect(featuredKey('d', target)).toBe('d:frame:f1');
    expect(featuredKey('d', { kind: 'blocks', blockIds: ['f1'] })).toBe(
      'd:blocks:f1'
    );
    expect(featuredTargetMode(target)).toBe('edgeless');
  });
});
