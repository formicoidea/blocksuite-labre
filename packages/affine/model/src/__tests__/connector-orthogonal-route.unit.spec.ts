import { Bound, PointLocation } from '@labre/global/gfx';
import { describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { ConnectorElementModel } from '../index.js';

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
});
