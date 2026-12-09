/**
 * Who a `bump` / `gap` connector hops over (ADR 0060), and what it costs.
 *
 * Why it exists: the PO's acceptance is about the STACKING, not the geometry
 * — a bump-mode connector above another bumps where it crosses it, the same
 * connector below it does not, and changing the mode changes every crossing
 * at once. `crossingPlanOf` is the one place that reads the canvas (grid,
 * paint order, this viewer's visibility) to answer it, so each rule is pinned
 * here over a fake renderer. And it runs inside the paint loop: the budget
 * test holds 500 crossing orthogonal connectors, all in bump mode, under one
 * frame (`FRAME_BUDGET_MS`, the house budget of `canvas-layers.unit.spec.ts`
 * and the Wardley bench).
 */
import type { CanvasRenderer } from '@labre/affine-block-surface';
import {
  type ConnectorCrossing,
  ConnectorElementModel,
  ConnectorMode,
  PointStyle,
} from '@labre/affine-model';
import { Bound, type IVec } from '@labre/global/gfx';
import { Subject } from 'rxjs';
import { describe, expect, test } from 'vitest';

import {
  crossingModeOf,
  crossingPlanOf,
} from '../element-renderer/crossings-below.js';

const FRAME_BUDGET_MS = 16;
const SAMPLES = 10;

/** The fake grid's cell size: coarse buckets, as the real `GridManager` keeps. */
const GRID_CELL = 100;

/** A cell's key; the fake canvases stay well inside ±1e5 cells. */
const cellKey = (cx: number, cy: number) => cx * 1e5 + cy;
const cellOf = (coordinate: number) => Math.floor(coordinate / GRID_CELL);

interface FakeOptions {
  /** Absolute polyline. */
  path: IVec[];
  crossing?: ConnectorCrossing | string;
  mode?: ConnectorMode;
  rough?: boolean;
  hidden?: boolean;
  frontEndpointStyle?: PointStyle;
  rearEndpointStyle?: PointStyle;
}

/**
 * A connector as the renderer reads it: a real `ConnectorElementModel`
 * prototype (the code asks `instanceof`), with the few props it reads.
 */
function fakeConnector(options: FakeOptions): ConnectorElementModel {
  const xs = options.path.map(p => p[0]);
  const ys = options.path.map(p => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const bound = new Bound(x, y, Math.max(...xs) - x, Math.max(...ys) - y);
  const props = {
    crossing: options.crossing,
    mode: options.mode ?? ConnectorMode.Orthogonal,
    rough: options.rough,
    hidden: options.hidden ?? false,
    display: true,
    strokeWidth: 2,
    // Headless by default: the head rule is pinned in `crossings.unit.spec.ts`.
    frontEndpointStyle: options.frontEndpointStyle ?? PointStyle.None,
    rearEndpointStyle: options.rearEndpointStyle ?? PointStyle.None,
    absolutePath: options.path,
    path: options.path.map(([px, py]) => [px - x, py - y]),
    deserializedXYWH: [x, y, bound.w, bound.h],
    elementBound: bound,
  };
  // Own data properties shadow the prototype's field accessors; a plain
  // literal keeps them fast to read, as a real model's are.
  return Object.setPrototypeOf(props, ConnectorElementModel.prototype);
}

/**
 * The slice of `CanvasRenderer` the planner reads: the grid (a bucket index
 * stands in for it), the paint order (`elements` in the order given, bottom
 * first), and this viewer's visibility.
 */
function fakeRenderer(
  elements: ConnectorElementModel[],
  locallyHidden: ReadonlySet<ConnectorElementModel> = new Set()
) {
  const layerUpdated = new Subject<void>();
  const layers = [{ elements }];
  // Bucketed like the real grid, so the budget measures the planner and not
  // a scan of every connector per search. Each connector sits in the cell of
  // its top-left corner; a search widens its cells by the largest connector.
  const buckets = new Map<number, ConnectorElementModel[]>();
  let widest = 0;
  let tallest = 0;
  for (const model of elements) {
    const { x, y, w, h } = model.elementBound;
    widest = Math.max(widest, w);
    tallest = Math.max(tallest, h);
    const key = cellKey(cellOf(x), cellOf(y));
    buckets.set(key, [...(buckets.get(key) ?? []), model]);
  }
  const renderer = {
    layerManager: { layers, slots: { layerUpdated } },
    grid: {
      search: (
        { x, y, w, h }: Bound,
        options: { filter: [(model: unknown) => boolean] }
      ) => {
        const found: ConnectorElementModel[] = [];
        for (let cx = cellOf(x - widest); cx <= cellOf(x + w); cx++) {
          for (let cy = cellOf(y - tallest); cy <= cellOf(y + h); cy++) {
            for (const model of buckets.get(cellKey(cx, cy)) ?? []) {
              const b = model.elementBound;
              if (
                b.x <= x + w &&
                x <= b.x + b.w &&
                b.y <= y + h &&
                y <= b.y + b.h &&
                options.filter[0](model)
              ) {
                found.push(model);
              }
            }
          }
        }
        return found;
      },
    },
    std: {
      get: () => ({
        localVisibility: {
          isHidden: (model: ConnectorElementModel) => locallyHidden.has(model),
        },
      }),
    },
  };
  return {
    renderer: renderer as unknown as CanvasRenderer,
    /** Restack, as the layer manager does on an `index` change. */
    restack(order: ConnectorElementModel[]) {
      layers[0].elements = order;
      layerUpdated.next();
    },
  };
}

const horizontal = (crossing?: ConnectorCrossing) =>
  fakeConnector({
    path: [
      [0, 100],
      [400, 100],
    ],
    crossing,
  });
const vertical = (crossing?: ConnectorCrossing) =>
  fakeConnector({
    path: [
      [200, 0],
      [200, 200],
    ],
    crossing,
  });

const hopCount = (plan: ReturnType<typeof crossingPlanOf>) =>
  plan?.hops.reduce((sum, segment) => sum + segment.length, 0) ?? 0;

describe('crossingModeOf', () => {
  test('absent is flat, and so is a value this build does not know', () => {
    expect(crossingModeOf(horizontal())).toBeNull();
    expect(
      crossingModeOf(
        fakeConnector({
          path: [
            [0, 0],
            [1, 1],
          ],
          crossing: 'zigzag',
        })
      )
    ).toBeNull();
    expect(crossingModeOf(horizontal('bump'))).toBe('bump');
    expect(crossingModeOf(horizontal('gap'))).toBe('gap');
  });
});

describe('crossingPlanOf: who is below', () => {
  test('a bump connector ABOVE another hops where it crosses it', () => {
    const below = vertical();
    const above = horizontal('bump');
    const { renderer } = fakeRenderer([below, above]);

    expect(hopCount(crossingPlanOf(above, renderer))).toBe(1);
  });

  test('a bump connector BELOW another does not hop under it', () => {
    const upper = vertical();
    const lower = horizontal('bump');
    const { renderer } = fakeRenderer([lower, upper]);

    expect(crossingPlanOf(lower, renderer)).toBeNull();
  });

  test('a restack is seen at the next paint', () => {
    const other = vertical();
    const bumping = horizontal('bump');
    const { renderer, restack } = fakeRenderer([bumping, other]);
    expect(crossingPlanOf(bumping, renderer)).toBeNull();

    restack([other, bumping]);
    expect(hopCount(crossingPlanOf(bumping, renderer))).toBe(1);
  });

  test('a flat connector never plans, whatever lies below', () => {
    const { renderer } = fakeRenderer([vertical(), horizontal()]);
    const flat = horizontal();
    expect(crossingPlanOf(flat, renderer)).toBeNull();
  });

  test('a connector hidden for this viewer is not hopped over', () => {
    const hiddenHere = vertical();
    const above = horizontal('gap');
    const { renderer } = fakeRenderer(
      [hiddenHere, above],
      new Set([hiddenHere])
    );

    expect(crossingPlanOf(above, renderer)).toBeNull();
  });

  test('a curved connector neither hops nor is hopped over (v1)', () => {
    const curvedBelow = fakeConnector({
      path: [
        [200, 0],
        [200, 200],
      ],
      mode: ConnectorMode.Curve,
    });
    const curvedAbove = fakeConnector({
      path: [
        [0, 100],
        [400, 100],
      ],
      mode: ConnectorMode.Curve,
      crossing: 'bump',
    });
    const straightAbove = horizontal('bump');

    expect(
      crossingPlanOf(
        straightAbove,
        fakeRenderer([curvedBelow, straightAbove]).renderer
      )
    ).toBeNull();
    expect(
      crossingPlanOf(
        curvedAbove,
        fakeRenderer([vertical(), curvedAbove]).renderer
      )
    ).toBeNull();
  });

  test('a hand-drawn connector does not hop (v1)', () => {
    const rough = fakeConnector({
      path: [
        [0, 100],
        [400, 100],
      ],
      crossing: 'bump',
      rough: true,
    });
    expect(
      crossingPlanOf(rough, fakeRenderer([vertical(), rough]).renderer)
    ).toBeNull();
  });

  test('a connector off the canvas (a ghost) has nothing below it', () => {
    const ghost = horizontal('bump');
    expect(
      crossingPlanOf(ghost, fakeRenderer([vertical()]).renderer)
    ).toBeNull();
  });

  test('the plan is in the connector’s own frame, the one `path` is in', () => {
    const below = vertical();
    const above = fakeConnector({
      path: [
        [50, 100],
        [450, 100],
      ],
      crossing: 'bump',
    });
    const plan = crossingPlanOf(above, fakeRenderer([below, above]).renderer)!;

    // x = 200 on the canvas is 150 along a path that starts at x = 50.
    expect(plan.hops[0][0].start + plan.radius).toBe(150);
    expect(plan.points[0]).toEqual([0, 0]);
  });
});

describe('budget', () => {
  /**
   * 500 Z-routed orthogonal connectors on a 25 × 20 lattice, each one
   * overlapping its neighbours: every one in bump mode, each planned against
   * every connector painted below it that its bound meets.
   */
  function network() {
    const COLUMNS = 25;
    const COUNT = 500;
    return Array.from({ length: COUNT }, (_, i) => {
      const x = (i % COLUMNS) * 40;
      const y = Math.floor(i / COLUMNS) * 30;
      return fakeConnector({
        path: [
          [x, y],
          [x + 100, y],
          [x + 100, y + 90],
          [x + 200, y + 90],
        ],
        crossing: 'bump',
      });
    });
  }

  test(`500 crossing bump connectors are planned under ${FRAME_BUDGET_MS} ms`, () => {
    const connectors = network();
    const { renderer } = fakeRenderer(connectors);

    const samples = Array.from({ length: SAMPLES }, () => {
      const start = performance.now();
      const hops = connectors.reduce(
        (sum, connector) => sum + hopCount(crossingPlanOf(connector, renderer)),
        0
      );
      return { ms: performance.now() - start, hops };
    });

    // The network really crosses: this measures hops, not empty plans.
    expect(samples[0].hops).toBeGreaterThan(connectors.length);
    const best = Math.min(...samples.map(sample => sample.ms));
    expect(best).toBeLessThan(FRAME_BUDGET_MS);
  });
});
