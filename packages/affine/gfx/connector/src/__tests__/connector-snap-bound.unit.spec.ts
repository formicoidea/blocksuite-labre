/**
 * Where a Shift snap measures its angle from when the OTHER end is bound to an
 * element (#843, ported from upstream toeverything/AFFiNE#16056).
 *
 * The defect this guards: an end bound to a shape without a fixed anchor sits
 * on whichever anchor is nearest the free end, so snapping around the anchor
 * it sits on NOW can move the free end into another anchor's territory — the
 * bound end then jumps sides and the drawn angle is no longer a 15 degree
 * step. `getConnectorSnapOrigin` hands over every anchor and
 * `resolveConnectorDragPoint` keeps the snapped point inside the chosen
 * anchor's territory, diagonal tie break included.
 *
 * The assertions read the path Labre's own `ConnectorPathGenerator` draws for
 * the snapped point, not the snap's arithmetic: the generator picks the
 * floating anchor with `getAnchors` (centre anchor included), so the origin
 * must offer exactly those anchors. Under happy-dom: the orthogonal router
 * reads rotated bounds through `DOMRect`.
 *
 * @vitest-environment happy-dom
 */
import { type ConnectorElementModel, ConnectorMode } from '@labre/affine-model';
import { type IVec, PointLocation } from '@labre/global/gfx';
import type { GfxModel } from '@labre/std/gfx';
import { describe, expect, test } from 'vitest';

import {
  ConnectorPathGenerator,
  getConnectorSnapOrigin,
} from '../connector-manager.js';
import { resolveConnectorDragPoint } from '../connector-snap.js';

/** A minimal axis aligned rectangle that behaves like a connectable element. */
class FakeRect {
  readonly rotate = 0;
  readonly xywh: string;

  constructor(
    readonly id: string,
    private readonly x: number,
    private readonly y: number,
    private readonly w: number,
    private readonly h: number
  ) {
    this.xywh = JSON.stringify([x, y, w, h]);
  }

  getLineIntersections(from: IVec, to: IVec) {
    const [cx, cy] = [this.x + this.w / 2, this.y + this.h / 2];
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const scale = Math.min(
      dx === 0 ? Infinity : this.w / 2 / Math.abs(dx),
      dy === 0 ? Infinity : this.h / 2 / Math.abs(dy)
    );
    return [new PointLocation([cx + dx * scale, cy + dy * scale])];
  }

  getRelativePointLocation(position: IVec) {
    return new PointLocation([
      this.x + position[0] * this.w,
      this.y + position[1] * this.h,
    ]);
  }
}

const asModel = (rect: FakeRect) => rect as unknown as GfxModel;

const rect = new FakeRect('rect', 0, 0, 100, 100);
const getElementById = (id: string) => (id === rect.id ? asModel(rect) : null);

// top, bottom, left and right anchors of `rect`, in the order `getAnchors`
// gives them (no centre anchor: a FakeRect is not a ShapeElementModel)
const anchors: IVec[] = [
  [50, 0],
  [50, 100],
  [0, 50],
  [100, 50],
];

function angleBetween(from: IVec, to: IVec) {
  return (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
}

function distanceToStep(angle: number, step = 15) {
  const remainder = Math.abs(angle) % step;
  return Math.min(remainder, step - remainder);
}

/** Where the path generator really puts the source of `{ id } -> { position }`. */
function generatedSourcePoint(
  mode: ConnectorMode,
  target: IVec,
  sourceRect = rect
): IVec {
  const connector = {
    mode,
    source: { id: sourceRect.id },
    target: { position: target },
    xywh: '',
    path: [],
    updatingPath: false,
  } as unknown as ConnectorElementModel;
  ConnectorPathGenerator.updatePath(connector, null, id =>
    id === sourceRect.id ? asModel(sourceRect) : null
  );
  const first = connector.path[0];
  const [x, y] = JSON.parse(connector.xywh);
  return [x + first[0], y + first[1]];
}

describe('getConnectorSnapOrigin', () => {
  test('a free endpoint is its own position', () => {
    const connector = { source: { position: [7, 9] as IVec }, target: {} };

    expect(getConnectorSnapOrigin(connector, 'source', getElementById)).toEqual(
      [7, 9]
    );
  });

  test('an endpoint with an explicit anchor resolves it from the element, not from the path', () => {
    const connector = {
      source: { id: 'rect', position: [1, 0.5] as IVec },
      target: { position: [300, 300] as IVec },
    };

    expect(getConnectorSnapOrigin(connector, 'source', getElementById)).toEqual(
      [100, 50]
    );
  });

  test('an endpoint bound without an anchor floats between the element anchors', () => {
    const connector = {
      source: { position: [300, 300] as IVec },
      target: { id: 'rect' },
    };

    const origin = getConnectorSnapOrigin(connector, 'target', getElementById);

    expect(origin).toEqual({ anchors });
  });

  test('is undefined when the element cannot be found', () => {
    const connector = { source: { id: 'gone' }, target: {} };

    expect(
      getConnectorSnapOrigin(connector, 'source', getElementById)
    ).toBeUndefined();
  });
});

describe('snapping around an endpoint that floats between element anchors', () => {
  test('the example where the anchor used to jump to a different side', () => {
    // pointer near [100, 300]: snapping around the right anchor [100, 50]
    // gives 90 degrees, but the bottom anchor [50, 100] is then nearer
    const { point } = resolveConnectorDragPoint({
      origin: { anchors },
      point: [100, 300],
      shift: true,
    });

    const source = generatedSourcePoint(ConnectorMode.Straight, point);
    expect(distanceToStep(angleBetween(source, point))).toBeLessThan(0.1);
  });

  test.each<[string, IVec]>([
    ['top-left', [-245, -345]],
    ['top-right', [245, -345]],
    ['bottom-left', [-245, 345]],
    ['bottom-right', [245, 345]],
  ])(
    'keeps diagonal tie-break inside the chosen anchor territory on a wide rectangle (%s)',
    (_quadrant, pointer) => {
      const wideRect = new FakeRect('wide', -250, -100, 500, 200);
      const origin = getConnectorSnapOrigin(
        { source: { id: wideRect.id }, target: { position: pointer } },
        'source',
        id => (id === wideRect.id ? asModel(wideRect) : null)
      );

      const { point } = resolveConnectorDragPoint({
        origin,
        point: pointer,
        shift: true,
      });

      const source = generatedSourcePoint(
        ConnectorMode.Straight,
        point,
        wideRect
      );
      expect(distanceToStep(angleBetween(source, point))).toBeLessThan(0.1);
    }
  );

  for (const mode of [
    ConnectorMode.Straight,
    ConnectorMode.Curve,
    ConnectorMode.Orthogonal,
  ] as const) {
    test(`the generated connector sits on a 15 degree step in mode ${mode}`, () => {
      let seed = 7;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

      for (let i = 0; i < 300; i++) {
        const pointer: IVec = [random() * 800 - 350, random() * 800 - 350];
        // skip pointers inside the shape, they would not be a drag target
        const insideShape =
          pointer[0] > -20 &&
          pointer[0] < 120 &&
          pointer[1] > -20 &&
          pointer[1] < 120;
        if (insideShape) continue;

        const { point } = resolveConnectorDragPoint({
          origin: { anchors },
          point: pointer,
          shift: true,
        });

        const source = generatedSourcePoint(mode, point);
        // the 0.05 diagonal tie break is worth at most ~0.1 degrees here
        expect(distanceToStep(angleBetween(source, point))).toBeLessThan(0.15);
      }
    });
  }

  test('falls back to the nearest anchor when no anchor is self consistent', () => {
    const { point, snapped } = resolveConnectorDragPoint({
      origin: { anchors: [[0, 0]] },
      point: [10, 1],
      shift: true,
    });

    expect(snapped).toBe(true);
    expect(point[1]).toBeCloseTo(0, 9);
  });

  test('cannot snap, and reports so, without an origin', () => {
    const result = resolveConnectorDragPoint({
      origin: undefined,
      point: [10, 1],
      shift: true,
    });

    expect(result).toEqual({ point: [10, 1], snapped: false });
  });
});
