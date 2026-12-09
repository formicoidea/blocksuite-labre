/**
 * A connector attached to the centre of a `centerAnchorOnly` POLYGON ends on
 * the polygon's outline (issue #828).
 *
 * `getAnchors` hands a `centerAnchorOnly` element (every EDGY, Wardley, BPMN,
 * C4 and UML node) one anchor, `coord: [0.5, 0.5]`, so a hand-drawn relation
 * stores `position: [0.5, 0.5]` on both ends. `_adjustCenterAnchorEndpoints`
 * clipped an end to the perimeter only when `isCenterAnchorPosition` held, and
 * that compared the stored position with the polygon's CENTROID: about
 * `[0.45, 0.5]` for the EDGY Activity chevron, `[0.47, 0.5]` for the Wardley
 * accelerator. The two disagreed, nothing was clipped, and the line ran
 * through the shape and its label to the middle of its bounding box. Rectangles
 * and ellipses were fine (their centre IS `[0.5, 0.5]`), and so were template
 * relations (no stored `position`, read by `_isPointAtShapeCenter`).
 *
 * Connectors already stored with `[0.5, 0.5]` are repaired on read, with no
 * write: the stored format is forever, so the reader accepts what the writer
 * always wrote. Those stored at the centroid (quick-connect from a chevron,
 * before #828) stay clipped too — the guards below.
 *
 * Quick-connect tested the polygon case before `centerAnchorOnly`, so a
 * chevron offered its vertices where every other EDGY node offers its centre
 * alone; the last block pins the order.
 *
 * @vitest-environment happy-dom
 */
import type { ConnectorElementModel } from '@labre/affine-model';
import {
  ConnectorMode,
  EdgyNodeElementModel,
  ShapeElementModel,
  ShapeType,
  WardleyNodeElementModel,
} from '@labre/affine-model';
import type { IVec } from '@labre/global/gfx';
import { Bound, polygonCentroid, Vec } from '@labre/global/gfx';
import type { GfxModel } from '@labre/std/gfx';
import { describe, expect, test } from 'vitest';

import { ConnectorPathGenerator } from '../connector-manager';
import { ConnectorTool } from '../connector-tool';

/** The stored centre of a centre-anchored end: what `getAnchors` hands out. */
const BOX_CENTRE: IVec = [0.5, 0.5];
/** How close to the outline a clipped end must land, in model units. */
const ON_OUTLINE = 0.5;

/** `ACTIVITY_VERTICES` of `gfx/edgy/src/node/consts.ts`. */
const CHEVRON: number[][] = [
  [0, 0],
  [0.8, 0],
  [1, 0.5],
  [0.8, 1],
  [0, 1],
];
/** `ACCELERATOR_VERTICES` of `gfx/wardley/src/node/consts.ts`. */
const ACCELERATOR: number[][] = [
  [0, 0.28],
  [0.55, 0.28],
  [0.55, 0],
  [1, 0.5],
  [0.55, 1],
  [0.55, 0.72],
  [0, 0.72],
];

/** A real model prototype (the manager tests `instanceof ShapeElementModel`). */
function shapeOf<T extends ShapeElementModel>(
  proto: T,
  id: string,
  xywh: string,
  shapeType: ShapeType,
  vertices: number[][] | null = null
): T {
  const model = Object.create(proto) as T;
  const bound = Bound.deserialize(xywh);
  Object.defineProperties(model, {
    id: { value: id },
    xywh: { value: xywh },
    deserializedXYWH: { value: bound.toXYWH() },
    elementBound: { value: bound },
    x: { value: bound.x },
    y: { value: bound.y },
    w: { value: bound.w },
    h: { value: bound.h },
    rotate: { value: 0 },
    shapeType: { value: shapeType },
    vertices: { value: vertices },
    radius: { value: 0 },
  });
  return model;
}

function connectorBetween(
  mode: ConnectorMode,
  sourcePosition: IVec,
  targetPosition: IVec
): ConnectorElementModel {
  return {
    mode,
    source: { id: 'a', position: sourcePosition },
    target: { id: 'b', position: targetPosition },
    xywh: '[0,0,0,0]',
    path: [],
    updatingPath: false,
  } as unknown as ConnectorElementModel;
}

/** The absolute outline of a polygon (or of the bound for a rectangle). */
function outlineOf(model: ShapeElementModel): IVec[] {
  const bound = Bound.deserialize(model.xywh);
  const verts = model.vertices ?? [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  return verts.map(([x, y]) => [bound.x + x * bound.w, bound.y + y * bound.h]);
}

/** Distance from `p` to the closest edge of the closed outline. */
function distanceToOutline(outline: IVec[], p: IVec): number {
  return outline.reduce((best, a, i) => {
    const b = outline[(i + 1) % outline.length];
    const ab = Vec.sub(b, a);
    const t = Math.max(
      0,
      Math.min(1, Vec.dpr(Vec.sub(p, a), ab) / Vec.dpr(ab, ab))
    );
    return Math.min(best, Vec.dist(p, Vec.add(a, Vec.mul(ab, t))));
  }, Infinity);
}

function routeBetween(
  a: ShapeElementModel,
  b: ShapeElementModel,
  connector: ConnectorElementModel
) {
  const byId = { a, b } as unknown as Record<string, GfxModel>;
  ConnectorPathGenerator.updatePath(connector, null, id => byId[id] ?? null);
  // The path is stored relative to the connector's own bound.
  const origin = Bound.deserialize(connector.xywh).tl as IVec;
  const path = connector.path.map(p => Vec.add(origin, [p[0], p[1]]));
  return { start: path[0], end: path[path.length - 1] };
}

const EDGY = EdgyNodeElementModel.prototype;
const WARDLEY = WardleyNodeElementModel.prototype;
const SHAPE = ShapeElementModel.prototype;

const MODES = [
  ['Straight', ConnectorMode.Straight],
  ['Orthogonal', ConnectorMode.Orthogonal],
  ['Curve', ConnectorMode.Curve],
] as const;

const SCENES = [
  {
    scene: 'EDGY Outcome (rect) → Activity (chevron)',
    a: () => shapeOf(EDGY, 'a', '[0,0,130,80]', ShapeType.Rect),
    b: () => shapeOf(EDGY, 'b', '[300,0,130,80]', ShapeType.Polygon, CHEVRON),
  },
  {
    scene: 'EDGY Activity (chevron) → Object (rect)',
    a: () => shapeOf(EDGY, 'a', '[0,0,130,80]', ShapeType.Polygon, CHEVRON),
    b: () => shapeOf(EDGY, 'b', '[300,0,130,80]', ShapeType.Rect),
  },
  {
    scene: 'EDGY Activity above an Activity',
    a: () => shapeOf(EDGY, 'a', '[0,0,130,80]', ShapeType.Polygon, CHEVRON),
    b: () => shapeOf(EDGY, 'b', '[0,300,130,80]', ShapeType.Polygon, CHEVRON),
  },
  {
    scene: 'Wardley accelerator → accelerator',
    a: () =>
      shapeOf(WARDLEY, 'a', '[0,0,80,40]', ShapeType.Polygon, ACCELERATOR),
    b: () =>
      shapeOf(WARDLEY, 'b', '[300,0,80,40]', ShapeType.Polygon, ACCELERATOR),
  },
];

const CASES = MODES.flatMap(([modeName, mode]) =>
  SCENES.map(scene => ({ ...scene, modeName, mode }))
);

describe('a centre-anchored end on a centerAnchorOnly polygon (#828)', () => {
  test.each(CASES)(
    '$modeName, $scene: both ends stored at [0.5, 0.5] stop on the outline',
    ({ a, b, mode }) => {
      const source = a();
      const target = b();
      const { start, end } = routeBetween(
        source,
        target,
        connectorBetween(mode, BOX_CENTRE, BOX_CENTRE)
      );

      expect(distanceToOutline(outlineOf(source), start)).toBeLessThan(
        ON_OUTLINE
      );
      expect(distanceToOutline(outlineOf(target), end)).toBeLessThan(
        ON_OUTLINE
      );
    }
  );

  test.each(MODES)(
    '%s, guard: a plain polygon anchored at its centroid is still clipped',
    (_name, mode) => {
      // The centroid path (quick-connect on a plain polygon, the polygon
      // centre anchor) is the one that already worked; the fix keeps it.
      const source = shapeOf(SHAPE, 'a', '[0,0,130,80]', ShapeType.Rect);
      const target = shapeOf(
        SHAPE,
        'b',
        '[300,0,130,80]',
        ShapeType.Polygon,
        CHEVRON
      );
      const { end } = routeBetween(
        source,
        target,
        connectorBetween(mode, BOX_CENTRE, polygonCentroid(CHEVRON))
      );

      expect(distanceToOutline(outlineOf(target), end)).toBeLessThan(
        ON_OUTLINE
      );
    }
  );

  test.each(MODES)(
    '%s, guard: an EDGY chevron end stored at its centroid stays clipped',
    (_name, mode) => {
      // Quick-connect from a chevron stored the centroid before #828. Those
      // documents exist: the reader keeps clipping them.
      const source = shapeOf(
        EDGY,
        'a',
        '[0,0,130,80]',
        ShapeType.Polygon,
        CHEVRON
      );
      const target = shapeOf(EDGY, 'b', '[300,0,130,80]', ShapeType.Rect);
      const { start } = routeBetween(
        source,
        target,
        connectorBetween(mode, polygonCentroid(CHEVRON), BOX_CENTRE)
      );

      expect(distanceToOutline(outlineOf(source), start)).toBeLessThan(
        ON_OUTLINE
      );
    }
  );
});

/** The chevron's top-right vertex `[0.8, 0]` on a 130 × 80 box, in model units. */
const ON_TOP_RIGHT_VERTEX: IVec = [104, 0];

/** A connector tool reduced to what `quickConnect` reads before it draws. */
function quickConnectFrom(element: GfxModel, point: IVec) {
  const tool = Object.create(ConnectorTool.prototype) as ConnectorTool;
  Object.defineProperties(tool, {
    gfx: {
      value: { viewport: { toModelCoord: (x: number, y: number) => [x, y] } },
    },
    std: { value: { getOptional: () => null } },
    _overlay: { value: null },
    _createConnector: { value: () => {} },
    findTargetByPoint: { value: () => {} },
  });
  tool.quickConnect(point, element);
  return (tool as unknown as { _source: { position: IVec } })._source;
}

describe('quick-connect from a centerAnchorOnly polygon (#828)', () => {
  test('an EDGY Activity offers its centre alone, as getAnchors does', () => {
    const chevron = shapeOf(
      EDGY,
      'a',
      '[0,0,130,80]',
      ShapeType.Polygon,
      CHEVRON
    );

    // Pressed on the chevron's top-right vertex: a polygon would snap there.
    expect(quickConnectFrom(chevron, ON_TOP_RIGHT_VERTEX).position).toEqual(
      BOX_CENTRE
    );
  });

  test('guard: a plain polygon still offers its vertices', () => {
    const polygon = shapeOf(
      SHAPE,
      'a',
      '[0,0,130,80]',
      ShapeType.Polygon,
      CHEVRON
    );

    expect(quickConnectFrom(polygon, ON_TOP_RIGHT_VERTEX).position).toEqual(
      CHEVRON[1]
    );
  });
});
