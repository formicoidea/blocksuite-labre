/**
 * The repaint half of connector line jumps (ADR 0060).
 *
 * Why it exists: the canvas repaints per stacking canvas, so when a connector
 * moves, only its own layer is redrawn — a bump-mode connector above it on
 * ANOTHER canvas layer kept its hop at the old crossing. The watcher refreshes
 * the hopping connectors that meet the moved connector's old or new bound,
 * and nothing else: a flat connector, a shape, a change that is not geometry.
 */
import { CanvasRenderer } from '@labre/affine-block-surface';
import { ConnectorElementModel, ConnectorMode } from '@labre/affine-model';
import { Bound } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import { signal } from '@preact/signals-core';
import { Subject } from 'rxjs';
import { describe, expect, test, vi } from 'vitest';

import { ConnectorCrossingRepaintWatcher } from '../element-renderer/crossing-repaint.js';

function fakeConnector(id: string, bound: Bound, crossing?: 'bump') {
  const model = Object.create(ConnectorElementModel.prototype);
  for (const [key, value] of Object.entries({
    id,
    crossing,
    mode: ConnectorMode.Orthogonal,
    elementBound: bound,
  })) {
    Object.defineProperty(model, key, { value });
  }
  return model as ConnectorElementModel;
}

function mount(elements: ConnectorElementModel[]) {
  const elementUpdated = new Subject<{
    id: string;
    props: Record<string, unknown>;
    oldValues: Record<string, unknown>;
  }>();
  const surface = {
    elementUpdated,
    getElementById: (id: string) => elements.find(e => e.id === id) ?? null,
  };
  const refresh = vi.fn();
  const renderer = Object.create(CanvasRenderer.prototype);
  Object.assign(renderer, {
    refresh,
    grid: {
      search: (
        bound: Bound,
        options: { filter: [(model: unknown) => boolean] }
      ) =>
        elements.filter(
          model =>
            // Overlap, containment included, as the grid answers.
            model.elementBound.minX <= bound.maxX &&
            bound.minX <= model.elementBound.maxX &&
            model.elementBound.minY <= bound.maxY &&
            bound.minY <= model.elementBound.maxY &&
            options.filter[0](model)
        ),
    },
  });
  const gfx = {
    surface$: signal(surface),
    surfaceComponent: { renderer },
  };
  const std = { get: () => gfx } as unknown as BlockStdScope;
  const watcher = new ConnectorCrossingRepaintWatcher(std);
  watcher.mounted();
  return { elementUpdated, refresh, watcher };
}

const refreshed = (refresh: ReturnType<typeof vi.fn>) =>
  refresh.mock.calls.flatMap(([target]) =>
    (target.elements as ConnectorElementModel[]).map(model => model.id)
  );

describe('ConnectorCrossingRepaintWatcher', () => {
  const moved = fakeConnector('moved', new Bound(0, 0, 100, 100));
  const hopsNew = fakeConnector(
    'hops-new',
    new Bound(50, 50, 100, 100),
    'bump'
  );
  const hopsOld = fakeConnector(
    'hops-old',
    new Bound(500, 500, 100, 100),
    'bump'
  );
  const flat = fakeConnector('flat', new Bound(50, 50, 100, 100));
  const far = fakeConnector('far', new Bound(2000, 2000, 10, 10), 'bump');
  const all = [moved, hopsNew, hopsOld, flat, far];

  test('a moved connector repaints the hopping connectors at its old and new place', () => {
    const { elementUpdated, refresh } = mount(all);

    elementUpdated.next({
      id: 'moved',
      props: { xywh: '[0,0,100,100]' },
      oldValues: { xywh: '[520,520,40,40]' },
    });

    expect(refreshed(refresh).sort()).toEqual(['hops-new', 'hops-old']);
  });

  test('a change that is not geometry repaints nothing', () => {
    const { elementUpdated, refresh } = mount(all);

    elementUpdated.next({
      id: 'moved',
      props: { stroke: 'red' },
      oldValues: {},
    });

    expect(refresh).not.toHaveBeenCalled();
  });

  test('nothing hopping nearby, nothing refreshed', () => {
    const { elementUpdated, refresh } = mount([moved, flat]);

    elementUpdated.next({ id: 'moved', props: { path: [] }, oldValues: {} });

    expect(refresh).not.toHaveBeenCalled();
  });

  test('unmounted, it no longer listens', () => {
    const { elementUpdated, refresh, watcher } = mount(all);
    watcher.unmounted();

    elementUpdated.next({ id: 'moved', props: { mode: 1 }, oldValues: {} });

    expect(refresh).not.toHaveBeenCalled();
  });
});
