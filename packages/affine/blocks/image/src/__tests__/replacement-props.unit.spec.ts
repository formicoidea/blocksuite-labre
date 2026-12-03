import { describe, expect, it } from 'vitest';

import {
  cropToBox,
  imageReplacementProps,
  ratioCrop,
  storedImageBox,
} from '../store';

/**
 * What « Replace » writes on an image block, as plain data from the package's
 * `./store` entry: no model, no `std`, no DOM, the measurement passed in. A
 * host with no editor (the Labre workspace connector rewriting a stored page
 * for Replace › Everywhere) writes the very props `replaceImageSource` writes;
 * `asset-picker.unit.spec.ts` holds the same cases through the model wrapper.
 *
 * **What it would catch**: the store entry losing these exports, or the pure
 * function drifting from the editor's (`replacementProps` now delegates to it).
 */

const source = { sourceId: 'new', size: 42 };
const square = { width: 50, height: 50 };
/** A 2:1 window on the square: its middle half. */
const HALF = { x: 0, y: 0.25, w: 1, h: 0.5 };

describe('imageReplacementProps', () => {
  it('never moves the frame of a canvas image, and cuts the picture to it', () => {
    expect(
      imageReplacementProps(true, { xywh: '[10,20,100,50]' }, source, square)
    ).toEqual({ ...source, width: 50, height: 50, crop: HALF });
  });

  it('keeps the frame a page image shows, crop included', () => {
    // Stored 300 × 150 with no crop: the frame is 300 × 150, and the square
    // arrives as a whole picture of 300 × 300 cut to its middle half.
    expect(
      imageReplacementProps(
        false,
        { xywh: '[0,0,0,0]', width: 300, height: 150 },
        source,
        square
      )
    ).toEqual({ ...source, width: 300, height: 300, crop: HALF });
  });

  it('writes no crop when the picture already has the frame’s proportions', () => {
    expect(
      imageReplacementProps(
        false,
        { xywh: '[0,0,0,0]', width: 300, height: 150 },
        source,
        { width: 80, height: 40 }
      )
    ).toEqual({ ...source, width: 300, height: 150 });
  });

  it('takes a measured box for a page image with no stored size', () => {
    expect(
      imageReplacementProps(false, { xywh: '[0,0,0,0]' }, source, square, {
        w: 100,
        h: 100,
      })
    ).toEqual({ ...source, width: 100, height: 100 });
  });

  it('changes only the source of a page image never laid out', () => {
    expect(
      imageReplacementProps(false, { xywh: '[0,0,0,0]' }, source, square)
    ).toEqual(source);
  });
});

describe('the helpers it is made of', () => {
  it('ratioCrop is the largest centred window of a ratio', () => {
    expect(ratioCrop(2, 50, 50)).toEqual(HALF);
    expect(ratioCrop(0, 50, 50)).toEqual({ x: 0, y: 0, w: 1, h: 1 });
  });

  it('cropToBox writes nothing for a whole picture', () => {
    expect(cropToBox({ w: 100, h: 50 }, { width: 200, height: 100 })).toEqual(
      {}
    );
    expect(cropToBox({ w: 100, h: 50 }, square)).toEqual({ crop: HALF });
  });

  it('storedImageBox reads the frame a stored crop shows', () => {
    expect(storedImageBox({ width: 300, height: 300, crop: HALF })).toEqual({
      w: 300,
      h: 150,
    });
    expect(storedImageBox({})).toBeNull();
  });
});
