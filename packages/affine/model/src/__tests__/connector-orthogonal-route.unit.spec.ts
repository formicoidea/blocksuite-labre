import { Bound, PointLocation } from '@labre/global/gfx';
import { describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import {
  ConnectorElementModel,
  isOrthogonalRoute,
  MAX_ORTHOGONAL_ROUTE_POINTS,
} from '../index.js';

/**
 * `orthogonalRoute` — the RED ZONE half of ADR 0059.
 *
 * `packages/affine/model` is the file format, so the first assertion is the
 * negative one: a connector nobody re-routed stores exactly the keys it stored
 * before the field existed, and a reset takes the key OUT of the map rather
 * than leaving an `undefined` behind (a phantom key syncs to every peer and
 * ships in every snapshot). The rest pins what the model itself does with the
 * absolute points: they ride along when the whole connector moves and follow
 * the matrix of a resize, the way `curveControlPoint` does.
 *
 * The resize case runs the way the connector view drives it — stash, one
 * `resize` per pointer move with the gesture's TOTAL matrix, pop — because
 * the first version applied that total matrix to the value the previous move
 * had already transformed, and the route compounded move after move (review
 * of e1a83b336); `curveControlPoint` shared the defect.
 *
 * Built on a real `Y.Doc`, like `connector-end-labels.unit.spec.ts`, because
 * "which keys are in the map" is only meaningful on an integrated map.
 */
function connector(id = 'connector-1') {
  const doc = new Y.Doc();
  const elements = doc.getMap<Y.Map<unknown>>('elements');
  const yMap = new Y.Map<unknown>();
  elements.set(id, yMap);

  const surface = {
    _decoratorState: { creating: false, deriving: false, skipField: false },
    getElementById: () => null,
    store: {
      readonly: false,
      transact: (fn: () => void) => doc.transact(fn),
      getBlock: () => undefined,
    },
  };

  const model = new ConnectorElementModel({
    id,
    yMap,
    model: surface as never,
    stashedStore: new Map(),
    onChange: () => {},
  });

  return { model, yMap };
}

describe('the orthogonal route field', () => {
  test('is absent from a connector nobody re-routed', () => {
    const { model, yMap } = connector();

    expect(model.orthogonalRoute).toBeUndefined();
    expect(yMap.has('orthogonalRoute')).toBe(false);
  });

  test('a reset removes the key instead of storing undefined', () => {
    const { model, yMap } = connector();

    model.orthogonalRoute = [
      [10, 10],
      [10, 40],
    ];
    expect(yMap.get('orthogonalRoute')).toEqual([
      [10, 10],
      [10, 40],
    ]);

    model.clearField('orthogonalRoute');

    expect(yMap.has('orthogonalRoute')).toBe(false);
    expect(model.orthogonalRoute).toBeUndefined();
  });

  test('moving the whole connector carries the route by the same offset', () => {
    const { model } = connector();
    model.xywh = '[0,0,100,50]';
    model.orthogonalRoute = [
      [50, 0],
      [50, 50],
    ];

    model.moveTo(new Bound(10, 5, 100, 50));

    expect(model.orthogonalRoute).toEqual([
      [60, 5],
      [60, 55],
    ]);
  });

  test('moving a connector without a route writes none', () => {
    const { model, yMap } = connector();
    model.xywh = '[0,0,100,50]';

    model.moveTo(new Bound(10, 5, 100, 50));

    expect(yMap.has('orthogonalRoute')).toBe(false);
  });

  test('a resize maps the route through the same matrix, and only when there is one', () => {
    const { model } = connector();
    const matrix = new DOMMatrix().translate(100, 0).scale(2, 1);
    const path = [new PointLocation([0, 0]), new PointLocation([100, 50])];

    expect(model.resize(path, matrix)).not.toHaveProperty('orthogonalRoute');

    model.orthogonalRoute = [
      [50, 0],
      [50, 50],
    ];
    expect(model.resize(path, matrix).orthogonalRoute).toEqual([
      [200, 0],
      [200, 50],
    ]);
  });

  test('successive resize moves apply the total matrix to the starting values', () => {
    const { model, yMap } = connector();
    model.orthogonalRoute = [
      [50, 0],
      [50, 50],
    ];
    model.curveControlPoint = [10, 20];
    const path = [new PointLocation([0, 0]), new PointLocation([100, 50])];
    const initial = {
      curveControlPoint: model.curveControlPoint,
      orthogonalRoute: model.orthogonalRoute,
    };

    model.stash('orthogonalRoute');
    model.stash('curveControlPoint');
    for (const scale of [1.25, 1.5, 1.75, 2]) {
      const props = model.resize(
        path,
        new DOMMatrix().scale(scale, 1),
        initial
      );
      model.orthogonalRoute = props.orthogonalRoute;
      model.curveControlPoint = props.curveControlPoint ?? null;
    }
    model.pop('orthogonalRoute');
    model.pop('curveControlPoint');

    expect(yMap.get('orthogonalRoute')).toEqual([
      [100, 0],
      [100, 50],
    ]);
    expect(yMap.get('curveControlPoint')).toEqual([20, 20]);
  });

  test.each([
    { label: 'a string', value: 'x' },
    { label: 'objects', value: [{ x: 1, y: 2 }] },
    { label: 'a non-finite point', value: [[Number.NaN, 1]] },
  ])('a malformed route ($label) is left exactly as it is', ({ value }) => {
    const { model, yMap } = connector();
    model.xywh = '[0,0,100,50]';
    yMap.set('orthogonalRoute', value);

    expect(() => model.moveTo(new Bound(10, 5, 100, 50))).not.toThrow();
    expect(yMap.get('orthogonalRoute')).toEqual(value);

    const props = model.resize(
      [new PointLocation([0, 0]), new PointLocation([100, 50])],
      new DOMMatrix().scale(2, 1)
    );
    expect(props).not.toHaveProperty('orthogonalRoute');
  });
});

describe('isOrthogonalRoute', () => {
  test.each([
    { value: undefined },
    { value: null },
    { value: [] },
    { value: 'route' },
    { value: [[1]] },
    { value: [[1, Number.POSITIVE_INFINITY]] },
    { value: [{ x: 1, y: 2 }] },
  ])('$value is not a route', ({ value }) => {
    expect(isOrthogonalRoute(value)).toBe(false);
  });

  test('a list of finite points is', () => {
    expect(
      isOrthogonalRoute([
        [0, 0],
        [10, 0],
      ])
    ).toBe(true);
  });
});

describe('the route length bound', () => {
  // A peer can store any array: an unbounded one froze every viewer in the
  // router (final review of ADR 0059), so past the bound it is malformed.
  const route = (n: number) => Array.from({ length: n }, (_, i) => [i, i % 2]);

  test('a route at the bound is a route, one point more is not', () => {
    expect(isOrthogonalRoute(route(MAX_ORTHOGONAL_ROUTE_POINTS))).toBe(true);
    expect(isOrthogonalRoute(route(MAX_ORTHOGONAL_ROUTE_POINTS + 1))).toBe(
      false
    );
  });

  test('an oversized route is left as it is by a move', () => {
    const { model, yMap } = connector();
    model.xywh = '[0,0,100,50]';
    const huge = route(50_000);
    yMap.set('orthogonalRoute', huge);
    model.moveTo(new Bound(10, 5, 100, 50));
    expect(yMap.get('orthogonalRoute')).toBe(huge);
  });
});
