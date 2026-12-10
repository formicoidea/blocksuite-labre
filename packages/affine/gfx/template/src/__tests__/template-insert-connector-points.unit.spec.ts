/**
 * A connector inserted from a template keeps its custom route and its curve
 * handle where its shapes are.
 *
 * `createInsertPlaceMiddleware` moves every element by the offset between the
 * template's bound and the insertion point, and a connector's free ends with
 * it. A connector also stores two absolute points — the elbowed route's bends
 * (ADR 0059) and the curve's control point — which the middleware left behind,
 * so the inserted connector was drawn through the template's original place.
 * A malformed stored route is not ours to fix: it is inserted as it was.
 */
import { Bound } from '@labre/global/gfx';
import type { BlockSnapshot, DocSnapshot } from '@labre/store';
import { Subject } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { createInsertPlaceMiddleware } from '../services/template-middlewares.js';
import type { SlotPayload, TemplateJob } from '../services/template.js';

function insert(connector: Record<string, unknown>) {
  const beforeInsert = new Subject<SlotPayload>();
  const job = {
    type: 'template',
    slots: { beforeInsert },
  } as unknown as TemplateJob;
  createInsertPlaceMiddleware(new Bound(100, 50, 10, 10))(job);

  const blockJson = {
    type: 'block',
    id: 'surface',
    flavour: 'affine:surface',
    props: { elements: { c: { type: 'connector', ...connector } } },
    children: [],
  } as unknown as BlockSnapshot;
  beforeInsert.next({
    type: 'template',
    template: {} as DocSnapshot,
    bound: new Bound(0, 0, 10, 10),
  });
  beforeInsert.next({ type: 'block', data: { blockJson } });
  return (blockJson.props.elements as Record<string, Record<string, unknown>>)
    .c;
}

const BOUND_ENDS = { source: { id: 'a' }, target: { id: 'b' } };

describe('inserting a template connector', () => {
  it('moves the stored route and the curve control point with the template', () => {
    const c = insert({
      ...BOUND_ENDS,
      orthogonalRoute: [
        [10, 0],
        [10, 20],
      ],
      curveControlPoint: [5, 5],
    });
    expect(c.orthogonalRoute).toEqual([
      [110, 50],
      [110, 70],
    ]);
    expect(c.curveControlPoint).toEqual([105, 55]);
  });

  it('leaves a malformed route and an absent one as they are', () => {
    expect(
      insert({ ...BOUND_ENDS, orthogonalRoute: 'x' }).orthogonalRoute
    ).toBe('x');
    expect(insert({ ...BOUND_ENDS })).not.toHaveProperty('orthogonalRoute');
  });
});
