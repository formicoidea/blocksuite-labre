import { describe, expect, it } from 'vitest';

import { importWardleySvg } from '../svg-import.js';

/**
 * The stage separators of a sketched map go with the axes (#783).
 *
 * Why this spec exists: the shape recogniser consumed the two axes and the
 * words written along them, but left the vertical lines a map draws between
 * its evolution stages as sketch strokes, on top of the native board's own.
 * They are now consumed by WHERE they are — strictly inside the plot, nearly
 * its whole height, ending on no component — dashed or not, as the axis
 * labels are by where they are written. A shorter line, or one that ends on
 * a component, still arrives.
 */

const map = (
  extra = ''
) => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700" viewBox="0 0 1000 700">
  <title>Tea shop</title>
  <line x1="80" y1="620" x2="960" y2="620" stroke="#000" stroke-width="2"/>
  <line x1="80" y1="620" x2="80" y2="40" stroke="#000" stroke-width="2"/>
  <line x1="300" y1="40" x2="300" y2="620" stroke="#999" stroke-dasharray="6 4"/>
  <line x1="520" y1="40" x2="520" y2="620" stroke="#999" stroke-dasharray="6 4"/>
  <path d="M 740 40 V 620" stroke="#999"/>
  <circle cx="700" cy="120" r="8" fill="#fff" stroke="#000"/>
  <text x="715" y="125" font-size="14">Customer</text>
  <circle cx="600" cy="300" r="8" fill="#fff" stroke="#000"/>
  <text x="615" y="305" font-size="14">Cup of tea</text>
  <line x1="700" y1="120" x2="600" y2="300" stroke="#000"/>
  ${extra}
</svg>`;

const sketched = (source: string) =>
  importWardleySvg(source).elements.filter(
    props =>
      props.role === undefined &&
      props.type !== 'text' &&
      // A node and its name are grouped; the group is no sketch.
      props.type !== 'group'
  );

describe('stage separators of a sketched map (#783)', () => {
  it('consumes the separators with the axes, dashed or not', () => {
    expect(sketched(map())).toEqual([]);
  });

  it('keeps a vertical line that spans only part of the plot', () => {
    expect(
      sketched(map('<line x1="400" y1="200" x2="400" y2="500" stroke="#000"/>'))
    ).toHaveLength(1);
  });

  it('keeps a tall vertical line that ends on a component', () => {
    expect(
      sketched(
        map(`<circle cx="450" cy="50" r="8" fill="#fff" stroke="#000"/>
          <text x="465" y="55" font-size="14">Power</text>
          <line x1="450" y1="50" x2="450" y2="615" stroke="#000"/>`)
      )
    ).toHaveLength(1);
  });
});
