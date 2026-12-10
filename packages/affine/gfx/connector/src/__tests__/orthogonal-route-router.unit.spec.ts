/**
 * The router draws a hand-moved route (ADR 0059) — end to end through
 * `ConnectorPathGenerator.updatePath`, the call the connector watcher makes.
 *
 * `orthogonal-route.unit.spec.ts` holds the geometry; this spec holds the
 * wiring the PO's acceptance depends on: a connector carrying
 * `orthogonalRoute` is drawn through it and not through the obstacle search,
 * the bends of the automatic route reproduce the automatic route (so the first
 * drag "freezes" nothing visible), a bound shape that moves recomputes only the
 * joins next to it, and an unreadable stored value is the automatic route.
 * Also the ports the segment handle reads (`orthogonalPorts`), and an end
 * segment slid as a whole drawn along its side with no stub.
 *
 * The elements are the stubs of `orthogonal-degenerate-route.unit.spec.ts`:
 * `getBoundWithRotation` needs `DOMRect`, hence the DOM environment.
 *
 * @vitest-environment happy-dom
 */
import type {
  Connection,
  LocalConnectorElementModel,
} from '@labre/affine-model';
import { ConnectorMode } from '@labre/affine-model';
import type { IVec, XYWH } from '@labre/global/gfx';
import {
  Bound,
  getPointsFromBoundWithRotation,
  linePolygonIntersects,
  PointLocation,
  polygonGetPointTangent,
  polygonNearestPoint,
} from '@labre/global/gfx';
import type { GfxModel } from '@labre/std/gfx';
import { describe, expect, it } from 'vitest';

import { ConnectorPathGenerator } from '../connector-manager';
import { ROUTE_ALIGN_EPSILON } from '../orthogonal-route';

function stubElement(xywh: XYWH): GfxModel {
  const bound = Bound.fromXYWH(xywh);
  const polygon = () => getPointsFromBoundWithRotation({ ...bound, rotate: 0 });
  return {
    xywh: bound.serialize(),
    rotate: 0,
    getLineIntersections: (start: IVec, end: IVec) =>
      linePolygonIntersects(start, end, polygon()),
    getNearestPoint: (point: IVec) => polygonNearestPoint(polygon(), point),
    getRelativePointLocation: (relative: IVec) => {
      const point = bound.getRelativePoint(relative);
      return new PointLocation(
        point,
        polygonGetPointTangent(bound.points, point)
      );
    },
  } as unknown as GfxModel;
}

type RoutedConnector = LocalConnectorElementModel & {
  orthogonalRoute?: unknown;
};

function makeConnector(source: Connection, target: Connection) {
  return {
    mode: ConnectorMode.Orthogonal,
    source,
    target,
    xywh: '[0,0,1,1]',
    path: [],
    updatingPath: false,
  } as unknown as RoutedConnector;
}

/** The drawn path in absolute coordinates, as `absolutePath` would hold it. */
function route(
  connector: RoutedConnector,
  elements: Record<string, GfxModel>
): IVec[] {
  ConnectorPathGenerator.updatePath(connector, null, id => elements[id]);
  const { x, y } = Bound.deserialize(connector.xywh);
  return connector.path.map(p => [p[0] + x, p[1] + y] as IVec);
}

function expectOrthogonal(path: IVec[]) {
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = path[i];
    const [bx, by] = path[i + 1];
    expect(
      Math.abs(ax - bx) <= ROUTE_ALIGN_EPSILON ||
        Math.abs(ay - by) <= ROUTE_ALIGN_EPSILON,
      `segment ${i}`
    ).toBe(true);
  }
}

function contains(path: IVec[], point: IVec) {
  return path.some(
    ([x, y]) =>
      Math.abs(x - point[0]) <= ROUTE_ALIGN_EPSILON &&
      Math.abs(y - point[1]) <= ROUTE_ALIGN_EPSILON
  );
}

/** Source on the left, target lower right; right side out, left side in. */
function board() {
  const elements: Record<string, GfxModel> = {
    a: stubElement([0, 0, 100, 100]),
    b: stubElement([400, 300, 100, 100]),
  };
  const connector = makeConnector(
    { id: 'a', position: [1, 0.5] },
    { id: 'b', position: [0, 0.5] }
  );
  return { elements, connector };
}

describe('an orthogonal connector with a stored route', () => {
  it('stores the bends of the automatic route and draws the same line', () => {
    const { elements, connector } = board();
    const auto = route(connector, elements);
    expect(auto.length).toBeGreaterThan(2);

    connector.orthogonalRoute = auto.slice(1, -1);

    expect(route(connector, elements)).toEqual(auto);
  });

  it('is drawn through its bends, not through the obstacle search', () => {
    const { elements, connector } = board();
    const bends: IVec[] = [
      [300, 50],
      [300, 350],
    ];
    connector.orthogonalRoute = bends;

    const path = route(connector, elements);

    expectOrthogonal(path);
    expect(path[0]).toEqual([100, 50]);
    expect(path[path.length - 1]).toEqual([400, 350]);
    expect(contains(path, [300, 50])).toBe(true);
    expect(contains(path, [300, 350])).toBe(true);
  });

  it('keeps its segments where they are when a bound shape moves', () => {
    const { elements, connector } = board();
    const bends: IVec[] = [
      [300, 50],
      [300, 350],
    ];
    connector.orthogonalRoute = bends;
    route(connector, elements);

    // The target moves 80 down: only its end and the join next to it follow.
    elements.b = stubElement([400, 380, 100, 100]);
    const path = route(connector, elements);

    expectOrthogonal(path);
    expect(path[path.length - 1]).toEqual([400, 430]);
    expect(contains(path, [300, 50])).toBe(true);
    // The vertical segment the user placed is still at x = 300.
    expect(path.filter(([x]) => x === 300).length).toBeGreaterThanOrEqual(2);
    expect(connector.orthogonalRoute).toEqual(bends);
  });

  it.each([
    { label: 'an empty list', value: [] },
    { label: 'a string', value: 'route' },
    { label: 'a non-finite point', value: [[Number.NaN, 0]] },
  ])('$label reads as the automatic route', ({ value }) => {
    const { elements, connector } = board();
    const auto = route(connector, elements);

    connector.orthogonalRoute = value;

    expect(route(connector, elements)).toEqual(auto);
  });

  it('is ignored by every other mode', () => {
    const { elements, connector } = board();
    connector.mode = ConnectorMode.Straight;
    const straight = route(connector, elements);

    connector.orthogonalRoute = [
      [300, 50],
      [300, 350],
    ];

    expect(route(connector, elements)).toEqual(straight);
  });
});

describe('an end segment slid along its side, through the router', () => {
  it('names the side each end leaves through, free ends excepted', () => {
    const { elements, connector } = board();
    const getter = (id: string) => elements[id] ?? null;
    expect(ConnectorPathGenerator.orthogonalPorts(connector, getter)).toEqual({
      start: [1, 0],
      end: [-1, 0],
    });

    const free = makeConnector(
      { id: 'a', position: [1, 0.5] },
      { position: [600, 600] }
    );
    expect(ConnectorPathGenerator.orthogonalPorts(free, getter)).toEqual({
      start: [1, 0],
      end: null,
    });
  });

  it('draws the leg along the side straight from the anchor, no stub', () => {
    const { elements, connector } = board();
    // The first segment dragged 30 up: up the right side, then across.
    const bends: IVec[] = [
      [100, 20],
      [300, 20],
      [300, 350],
    ];
    connector.orthogonalRoute = bends;

    expect(route(connector, elements)).toEqual([
      [100, 50],
      ...bends,
      [400, 350],
    ]);
  });
});
