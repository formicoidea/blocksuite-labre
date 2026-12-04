import { describe, expect, it } from 'vitest';

import { parseSvgSketch } from '../extensions/svg-sketch.js';

/**
 * A text turned by its own `transform` keeps its turn in the sketch.
 *
 * Why this spec exists: the walk ignored every `rotate`, so a label written
 * up a vertical axis (`transform="rotate(-90 …)"`, a Wardley map's "Value
 * chain") arrived as a horizontal text lying across the middle of the drawing
 * (recette 2026-12-04, A9). The text model stores a `rotate` about its box's
 * centre, so a rigid turn is kept exactly, with no stored-format change: the
 * box is the unturned one, centred where the file's turn puts it. A turn
 * mixed with a scale, or one on an ancestor group, is still ignored with the
 * walk's note.
 */

const run = (body: string) =>
  parseSvgSketch(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">${body}</svg>`,
    {}
  );

const boxOf = (xywh: unknown) => JSON.parse(String(xywh)) as number[];
const centreOf = (xywh: unknown) => {
  const [x, y, w, h] = boxOf(xywh);
  return [x + w / 2, y + h / 2];
};
const transformNotes = (result: ReturnType<typeof run>) =>
  result.report.notes.filter(note =>
    note.messageKey?.startsWith('com.labre.interchange.svg.transform')
  );

describe('a turned text keeps its turn', () => {
  it('stores the angle and centres the box where the turn draws it', () => {
    // Anchored in the middle (text-anchor) at (50, 200), turned about that
    // point: the box's centre sits half a line LEFT of the anchor once turned
    // a quarter anticlockwise, since the baseline is the box's bottom edge.
    const result = run(
      '<text x="50" y="200" font-size="20" text-anchor="middle" transform="rotate(-90 50 200)">Value chain</text>'
    );
    const [text] = result.elements;
    expect(text.type).toBe('text');
    expect(text.rotate).toBe(-90);
    const [cx, cy] = centreOf(text.xywh);
    const [, , , h] = boxOf(text.xywh);
    // Unturned centre: (50, 200 - 20 + h / 2); turned -90° about (50, 200).
    const dy = 200 - 20 + h / 2 - 200;
    expect(cx).toBeCloseTo(50 + dy, 5);
    expect(cy).toBeCloseTo(200, 5);
    expect(transformNotes(result)).toEqual([]);
  });

  it('applies a turn about the origin, as matplotlib and d3 write it', () => {
    const result = run(
      '<text x="-200" y="50" font-size="20" text-anchor="middle" transform="rotate(-90)">Value chain</text>'
    );
    const [text] = result.elements;
    expect(text.rotate).toBe(-90);
    const [cx, cy] = centreOf(text.xywh);
    // Drawn left of the drawing's middle, never at the unturned x = -200.
    expect(cx).toBeGreaterThan(0);
    expect(cx).toBeLessThan(60);
    expect(cy).toBeCloseTo(200, 5);
  });

  it('composes a translate before the turn in the order the file wrote', () => {
    const result = run(
      '<text x="0" y="0" font-size="20" text-anchor="middle" transform="translate(100 100) rotate(90)">Up</text>'
    );
    const [text] = result.elements;
    expect(text.rotate).toBe(90);
    const [cx, cy] = centreOf(text.xywh);
    const [, , , h] = boxOf(text.xywh);
    // Unturned centre (0, -20 + h / 2), turned 90° → (20 - h / 2, 0), then
    // moved by (100, 100).
    expect(cx).toBeCloseTo(100 + 20 - h / 2, 5);
    expect(cy).toBeCloseTo(100, 5);
  });

  it('leaves an unturned text exactly as before, with no rotate key', () => {
    const [text] = run(
      '<text x="10" y="30" font-size="20">Plain</text>'
    ).elements;
    expect(text).not.toHaveProperty('rotate');
    expect(boxOf(text.xywh).slice(0, 2)).toEqual([10, 10]);
  });

  it('still ignores, and says so, a turn it cannot keep exactly', () => {
    const scaled = run(
      '<text x="10" y="30" font-size="20" transform="rotate(30) scale(2)">Stretched</text>'
    );
    expect(scaled.elements[0]).not.toHaveProperty('rotate');
    expect(transformNotes(scaled).length).toBeGreaterThan(0);

    const grouped = run(
      '<g transform="rotate(-90 50 200)"><text x="50" y="200" font-size="20">In a group</text></g>'
    );
    expect(grouped.elements[0]).not.toHaveProperty('rotate');
    expect(transformNotes(grouped).length).toBeGreaterThan(0);
  });
});
