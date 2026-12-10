/**
 * Who a `bump` / `gap` connector hops over (ADR 0060), and what it costs.
 *
 * Why it exists: the PO's acceptance is about the STACKING, not the geometry
 * — a bump-mode connector above another bumps where it crosses it, the same
 * connector below it does not, and changing the mode changes every crossing
 * at once. `crossingPlanOf` is the one place that reads the canvas (grid,
 * paint order, this viewer's visibility) to answer it, so each rule is pinned
 * here over a fake renderer. And it runs inside the paint loop: the budget
 * tests hold 500 crossing orthogonal connectors, all in bump mode, and the
 * same scene with a third of them curved, under one frame (`FRAME_BUDGET_MS`,
 * the house budget of `canvas-layers.unit.spec.ts` and the Wardley bench).
 *
 * The kind matrix exists because of the PO's recette: every connector of a
 * board set to Bump and no bump drawn, every crossing there involving a curve
 * that the first version left out both above and below.
 */
import type { CanvasRenderer } from '@labre/affine-block-surface';
import {
  type ConnectorCrossing,
  ConnectorElementModel,
  ConnectorMode,
  PointStyle,
} from '@labre/affine-model';
import { Bound, type IVec, PointLocation } from '@labre/global/gfx';
import { Subject } from 'rxjs';
import { describe, expect, test } from 'vitest';

import {
  crossingModeOf,
  crossingPlanOf,
} from '../element-renderer/crossings-below.js';
import type { CrossingPlan } from '../element-renderer/crossings.js';

const FRAME_BUDGET_MS = 16;
// The best of 21, as the Wardley bench sweeps (`validation.bench.unit.spec.ts`):
// the best sample is the one a loaded runner cannot inflate, and 10 were too
// few for the mixed scene under the package's own parallel run.
const SAMPLES = 21;

/** The fake grid's cell size: coarse buckets, as the real `GridManager` keeps. */
const GRID_CELL = 100;

/** A cell's key; the fake canvases stay well inside ±1e5 cells. */
const cellKey = (cx: number, cy: number) => cx * 1e5 + cy;
const cellOf = (coordinate: number) => Math.floor(coordinate / GRID_CELL);

interface FakeOptions {
  /**
   * Absolute path; with `handles`, the points of a curve, each followed by its
   * out handle and the next one's in handle, as the connector manager builds
   * a curve.
   */
  path: IVec[];
  /** `[out of point i, in of point i + 1]`, relative, one pair per cubic. */
  handles?: Array<[IVec, IVec]>;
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
  const absolutePath = options.path.map(point => PointLocation.fromVec(point));
  options.handles?.forEach(([out, into], index) => {
    absolutePath[index].out = out;
    absolutePath[index + 1].in = into;
  });
  // The control points bound a curve, as they bound its painted stroke.
  const hull = absolutePath.flatMap(point => [
    point.toVec(),
    point.absIn,
    point.absOut,
  ]);
  const xs = hull.map(p => p[0]);
  const ys = hull.map(p => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  const bound = new Bound(x, y, Math.max(...xs) - x, Math.max(...ys) - y);
  const props = {
    crossing: options.crossing,
    mode:
      options.mode ??
      (options.handles ? ConnectorMode.Curve : ConnectorMode.Orthogonal),
    rough: options.rough,
    hidden: options.hidden ?? false,
    display: true,
    strokeWidth: 2,
    // Headless by default: the head rule is pinned in `crossings.unit.spec.ts`.
    frontEndpointStyle: options.frontEndpointStyle ?? PointStyle.None,
    rearEndpointStyle: options.rearEndpointStyle ?? PointStyle.None,
    absolutePath,
    path: absolutePath.map(point =>
      point.clone().setVec([point[0] - x, point[1] - y])
    ),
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

  /*
   * The PO's recette: every connector of a board set to Bump, and no bump,
   * because every crossing involved a curve (v1 left curves out both ways).
   * Each kind above each kind, every pair crossing exactly once.
   */
  const ABOVE = {
    straight: () =>
      fakeConnector({
        path: [
          [0, 100],
          [400, 100],
        ],
        mode: ConnectorMode.Straight,
        crossing: 'bump',
      }),
    elbowed: () =>
      fakeConnector({
        path: [
          [0, 60],
          [100, 60],
          [100, 100],
          [400, 100],
        ],
        crossing: 'bump',
      }),
    // An arch from (0, 100) to (400, 100), its top at y = 55.
    curve: () =>
      fakeConnector({
        path: [
          [0, 100],
          [400, 100],
        ],
        handles: [
          [
            [100, -60],
            [-100, -60],
          ],
        ],
        crossing: 'bump',
      }),
  };
  const BELOW = {
    straight: () =>
      fakeConnector({
        path: [
          [200, 0],
          [200, 200],
        ],
        mode: ConnectorMode.Straight,
      }),
    elbowed: () =>
      fakeConnector({
        path: [
          [250, 0],
          [250, 40],
          [200, 40],
          [200, 200],
        ],
      }),
    // A bulge from (200, 0) to (200, 200), its right-most point at x = 260.
    curve: () =>
      fakeConnector({
        path: [
          [200, 0],
          [200, 200],
        ],
        handles: [
          [
            [80, 60],
            [80, -60],
          ],
        ],
      }),
  };
  const KINDS = ['straight', 'elbowed', 'curve'] as const;

  test.each(
    KINDS.flatMap(above => KINDS.map(below => [above, below] as const))
  )('%s above %s: one hop, and none once restacked', (above, below) => {
    const upper = ABOVE[above]();
    const lower = BELOW[below]();
    const { renderer, restack } = fakeRenderer([lower, upper]);

    expect(hopCount(crossingPlanOf(upper, renderer))).toBe(1);

    restack([upper, lower]);
    expect(crossingPlanOf(upper, renderer)).toBeNull();
  });

  test('a curve’s plan is cut into its own cubics, in its own frame', () => {
    const below = BELOW.straight();
    const above = ABOVE.curve();
    const plan = crossingPlanOf(above, fakeRenderer([below, above]).renderer)!;

    expect('curves' in plan).toBe(true);
    if (!('curves' in plan)) return;
    // The arch's bound starts at its control points' top, y = 40.
    expect(plan.curves[0][0]).toEqual([0, 60]);
    expect(plan.curves[0][3]).toEqual([400, 60]);
    const [hop] = plan.hops[0];
    // The crossing at x = 200 is the middle of the symmetric arch.
    expect(hop.from).toBeLessThan(0.5);
    expect(hop.to).toBeGreaterThan(0.5);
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
    const plan = crossingPlanOf(
      above,
      fakeRenderer([below, above]).renderer
    ) as CrossingPlan;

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

  /**
   * The same lattice with every third connector a curve between the same
   * ends, its handles horizontal as the connector manager draws a free
   * curve: curves hop over elbows, elbows over curves, curves over curves.
   */
  function mixedNetwork() {
    return network().map((connector, i) => {
      if (i % 3 !== 0) return connector;
      const [start, , , end] = connector.absolutePath;
      return fakeConnector({
        path: [start.toVec(), end.toVec()],
        handles: [
          [
            [100, 0],
            [-100, 0],
          ],
        ],
        crossing: 'bump',
      });
    });
  }

  const bestPlanningTime = (connectors: ConnectorElementModel[]) => {
    const { renderer } = fakeRenderer(connectors);
    const samples = Array.from({ length: SAMPLES }, () => {
      const start = performance.now();
      const hops = connectors.reduce(
        (sum, connector) => sum + hopCount(crossingPlanOf(connector, renderer)),
        0
      );
      return { ms: performance.now() - start, hops };
    });
    return {
      hops: samples[0].hops,
      best: Math.min(...samples.map(sample => sample.ms)),
    };
  };

  test(`500 crossing bump connectors, a third of them curved, are planned under ${FRAME_BUDGET_MS} ms`, () => {
    const connectors = mixedNetwork();
    const { hops, best } = bestPlanningTime(connectors);

    // The curves, sampled, cost more segment pairs: the frame must still hold.
    expect(hops).toBeGreaterThan(connectors.length);
    expect(best).toBeLessThan(FRAME_BUDGET_MS);
  });

  test(`500 crossing bump connectors are planned under ${FRAME_BUDGET_MS} ms`, () => {
    const connectors = network();
    const { hops, best } = bestPlanningTime(connectors);

    // The network really crosses: this measures hops, not empty plans.
    expect(hops).toBeGreaterThan(connectors.length);
    expect(best).toBeLessThan(FRAME_BUDGET_MS);
  });
});
