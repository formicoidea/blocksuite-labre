/**
 * The "Mise en avant" seam (labre PRD Dashboard V3, lot C, plan P6): the
 * gesture, the marks and the way back, against a fake host.
 *
 * ## What it would have caught
 *
 * - A toolbar entry, a shortcut or a mark with no seam registered, or on a
 *   read-only document (the "mounts without provider" half of the seams
 *   table; C1 is an editor's gesture).
 * - The same selection made twice, or in another order, sent under two keys:
 *   the host would keep two entries and two events (C1, C6).
 * - A note, the page or a block inside a selected block counted as a passage
 *   of its own.
 * - A passage drawn twice because two people featured it, or drawn for a
 *   target that is gone; one that lost a block no longer drawn at all (C5).
 * - An excerpt read from a copy rather than from the document (C3, C5).
 *
 * Geometry is not exercised (happy-dom lays nothing out): `placeFeaturedMarks`
 * is the rule, `_locate` is stubbed.
 */
import {
  type FeaturedEntry,
  featuredExcerpt,
  FeaturedProvider,
  type FeaturedService,
  featureSelection,
  orderFeaturedBlocks,
  resolveFeaturedTarget,
  THREAD_EXCERPT_MAX,
  type ToolbarContext,
} from '@labre/affine-shared/services';
import { BlockSelection } from '@labre/std';
import { signal } from '@preact/signals-core';
import { nothing, render } from 'lit';
import { describe, expect, it, vi } from 'vitest';

import { featureCommand, featureToolbarConfig } from '../featured-toolbar.js';
import {
  type FeaturedMarkPlace,
  FeaturedMarksWidget,
  placeFeaturedMarks,
} from '../featured-widget.js';

interface FakeModel {
  id: string;
  flavour: string;
  text?: { toString: () => string };
  children: FakeModel[];
}

const block = (
  id: string,
  text = '',
  children: FakeModel[] = [],
  flavour = 'affine:paragraph'
): FakeModel => ({ id, flavour, text: { toString: () => text }, children });

/** page > note > [p1, list(l1 > p2), p3] */
function tree() {
  const p2 = block('p2', 'nested');
  const root = block(
    'page',
    '',
    [
      block(
        'note',
        '',
        [
          block('p1', 'Decision: ship on the 15th'),
          block('l1', 'Because', [p2], 'affine:list'),
          block('p3', 'Owner: Léa'),
        ],
        'affine:note'
      ),
    ],
    'affine:page'
  );
  const byId = new Map<string, unknown>();
  const index = (m: FakeModel) => {
    byId.set(m.id, m);
    m.children.forEach(index);
  };
  index(root);
  return { root, byId };
}

function fakeStore(over: { readonly?: boolean } = {}) {
  const { root, byId } = tree();
  return {
    id: 'doc-1',
    readonly: over.readonly ?? false,
    root,
    // A store hands back models; the fakes stand in for them.
    getModelById: (id: string) => (byId.get(id) ?? null) as never,
    byId,
  };
}

function fakeService(entries: FeaturedEntry[] = []): FeaturedService {
  return { featured$: signal(entries), feature: vi.fn(), open: vi.fn() };
}

function fakeStd(
  service: FeaturedService | null,
  over: { blocks?: string[]; readonly?: boolean } = {}
) {
  const store = fakeStore(over);
  return {
    store,
    host: undefined,
    getOptional: (identifier: unknown) =>
      identifier === FeaturedProvider ? service : null,
    selection: {
      filter: (type: unknown) =>
        type === BlockSelection
          ? (over.blocks ?? []).map(blockId => ({ blockId }))
          : [],
      find: () => null,
    },
  };
}

type Std = Parameters<typeof featureSelection>[0];
const asStd = (std: ReturnType<typeof fakeStd>) => std as unknown as Std;

describe('orderFeaturedBlocks', () => {
  it('orders by document, folds a child into its selected parent, drops containers', () => {
    const store = fakeStore();
    expect(
      orderFeaturedBlocks(store as never, ['p3', 'p2', 'l1', 'note', 'p1'])
    ).toEqual(['p1', 'l1', 'p3']);
  });

  it('keeps a child whose parent is not selected', () => {
    expect(orderFeaturedBlocks(fakeStore() as never, ['p2'])).toEqual(['p2']);
  });
});

describe('the gesture', () => {
  it('does nothing without a provider', () => {
    expect(featureSelection(asStd(fakeStd(null, { blocks: ['p1'] })))).toBe(
      false
    );
  });

  it('does nothing on a read-only document', () => {
    const service = fakeService();
    const std = fakeStd(service, { blocks: ['p1'], readonly: true });
    expect(featureSelection(asStd(std))).toBe(false);
    expect(service.feature).not.toHaveBeenCalled();
  });

  it('does nothing without a selection', () => {
    const service = fakeService();
    expect(featureSelection(asStd(fakeStd(service)))).toBe(false);
  });

  it('sends one key for the same passage, however it was selected', () => {
    const service = fakeService();
    featureSelection(asStd(fakeStd(service, { blocks: ['p3', 'p1'] })));
    featureSelection(asStd(fakeStd(service, { blocks: ['p1', 'p3'] })));
    const calls = vi.mocked(service.feature).mock.calls;
    expect(calls[0]![0]).toEqual({
      docId: 'doc-1',
      key: 'doc-1:blocks:p1,p3',
      target: { kind: 'blocks', blockIds: ['p1', 'p3'] },
    });
    expect(calls[1]![0].key).toBe(calls[0]![0].key);
  });

  it('is offered by the toolbar and the command only with the seam', () => {
    const ctx = (service: FeaturedService | null) =>
      ({
        std: fakeStd(service, { blocks: ['p1'] }),
      }) as unknown as ToolbarContext;
    const when = featureToolbarConfig.when;
    expect(when(ctx(null))).toBe(false);
    expect(when(ctx(fakeService()))).toBe(true);
    expect(
      featureCommand.when?.(asStd(fakeStd(null, { blocks: ['p1'] })))
    ).toBe(false);
  });
});

describe('a featured target', () => {
  it('keeps the blocks that are left, and nothing when none is', () => {
    const store = fakeStore();
    const target = { kind: 'blocks', blockIds: ['p1', 'gone'] } as const;
    expect(resolveFeaturedTarget(store, target)).toEqual({
      kind: 'blocks',
      blockIds: ['p1'],
    });
    expect(
      resolveFeaturedTarget(store, { kind: 'blocks', blockIds: ['gone'] })
    ).toBeNull();
  });

  it('reads its excerpt live from the document, cut like a thread excerpt', () => {
    const store = fakeStore();
    const target = { kind: 'blocks', blockIds: ['p1', 'l1'] } as const;
    expect(featuredExcerpt(store, target)).toBe(
      'Decision: ship on the 15th Because nested'
    );
    store.byId.set('p1', block('p1', 'Decision: ship on the 22nd'));
    expect(featuredExcerpt(store, target)).toBe(
      'Decision: ship on the 22nd Because nested'
    );
    store.byId.set('p1', block('p1', 'x'.repeat(THREAD_EXCERPT_MAX * 4)));
    expect(Array.from(featuredExcerpt(store, target))).toHaveLength(
      THREAD_EXCERPT_MAX
    );
    expect(featuredExcerpt(store, { kind: 'blocks', blockIds: ['gone'] })).toBe(
      ''
    );
  });
});

const entry = (id: string, blockIds: string[]): FeaturedEntry => ({
  id,
  target: { kind: 'blocks', blockIds },
});

const bar: FeaturedMarkPlace = {
  shape: 'bar',
  x: 0,
  top: 0,
  height: 0,
  badgeX: 0,
};

describe('placeFeaturedMarks', () => {
  it('draws one mark per target, none for a target it cannot place', () => {
    const placed = placeFeaturedMarks(
      [entry('a', ['p1']), entry('b', ['p1']), entry('c', ['gone'])],
      target =>
        target.kind === 'blocks' && target.blockIds[0] === 'gone' ? null : bar
    );
    expect(placed.map(p => p.entry.id)).toEqual(['a']);
  });
});

describe('the marks widget', () => {
  function renderWidget(service: FeaturedService | null) {
    const self = Object.create(FeaturedMarksWidget.prototype) as object;
    Object.defineProperties(self, {
      std: { value: fakeStd(service) },
      getBoundingClientRect: { value: () => new DOMRect() },
      _locate: {
        value: (target: { blockIds?: string[] }) =>
          target.blockIds?.[0] === 'gone' ? null : bar,
      },
    });
    const result = FeaturedMarksWidget.prototype.render.call(
      self as FeaturedMarksWidget
    );
    const container = document.createElement('div');
    render(result, container);
    return { result, container };
  }

  it('mounts without a provider and draws nothing', () => {
    expect(renderWidget(null).result).toBe(nothing);
  });

  it('draws a named badge per passage found, which opens its entry', () => {
    const service = fakeService([entry('e1', ['p1']), entry('e2', ['gone'])]);
    const { container } = renderWidget(service);
    const badges = container.querySelectorAll<HTMLButtonElement>(
      '[data-testid="featured-mark"]'
    );
    expect(badges).toHaveLength(1);
    expect(badges[0]!.getAttribute('aria-label')).toBe('Featured in workspace');
    badges[0]!.click();
    expect(service.open).toHaveBeenCalledWith('e1');
  });
});
