/**
 * A frame preview offers the page links its elements carry (Dashboard V3, P7,
 * PRD I2): a Wardley component linked to a page opens that page from a page
 * that only shows the frame, without entering the canvas.
 *
 * Held here: only `linkedDocId` makes a target (a `pivotDocId` is an identity
 * and opens nothing), the target sits over the element at the preview's scale,
 * and its name is the element's own label (a Wardley component's is the text
 * of its group), never anything read from the linked page.
 */
import * as Y from 'yjs';
import { describe, expect, test } from 'vitest';

import { linkTargets } from '../link-targets.js';

const ORIGIN_X = 100;
const ORIGIN_Y = 50;
const ZOOM = 0.5;
const BOX_W = 80;
const BOX_H = 40;
const OFFSET_X = 200;
const OFFSET_Y = 100;
const ORIGIN = { x: ORIGIN_X, y: ORIGIN_Y };
const viewport = {
  viewportX: ORIGIN.x,
  viewportY: ORIGIN.y,
  zoom: ZOOM,
  viewScale: 1,
};
const BOX = { w: BOX_W, h: BOX_H };
const OFFSET = { x: OFFSET_X, y: OFFSET_Y };
const AT_ORIGIN = { ...ORIGIN, ...BOX };

describe('linkTargets', () => {
  test('places a linked element over itself, at the preview scale', () => {
    const [target] = linkTargets(
      [
        {
          id: 'shape',
          linkedDocId: 'page-a',
          elementBound: {
            x: ORIGIN.x + OFFSET.x,
            y: ORIGIN.y + OFFSET.y,
            ...BOX,
          },
          text: 'Power',
        },
      ],
      viewport
    );
    expect(target).toEqual({
      id: 'shape',
      pageId: 'page-a',
      name: 'Power',
      left: OFFSET.x * ZOOM,
      top: OFFSET.y * ZOOM,
      width: BOX.w * ZOOM,
      height: BOX.h * ZOOM,
    });
  });

  test('offers nothing for an unlinked element, nor for a pivot binding', () => {
    const pivotOnly = {
      id: 'bound',
      pivotDocId: 'record',
      elementBound: AT_ORIGIN,
    };
    expect(
      linkTargets(
        [{ id: 'plain', elementBound: AT_ORIGIN }, pivotOnly],
        viewport
      )
    ).toEqual([]);
  });

  test('names a linked Wardley component after its label', () => {
    const doc = new Y.Doc();
    const label = doc.getText('label');
    label.insert(0, ' Kettle ');
    const [target] = linkTargets(
      [
        {
          id: 'group',
          linkedDocId: 'page-b',
          elementBound: AT_ORIGIN,
          title: doc.getText('title'),
          childElements: [{ text: undefined }, { text: label }],
        },
      ],
      viewport
    );
    expect(target?.name).toBe('Kettle');
  });

  test('keeps the caller’s layer order, topmost last', () => {
    const targets = linkTargets(
      ['below', 'above'].map(id => ({
        id,
        linkedDocId: `page-${id}`,
        elementBound: AT_ORIGIN,
      })),
      viewport
    );
    expect(targets.map(t => t.id)).toEqual(['below', 'above']);
  });
});
