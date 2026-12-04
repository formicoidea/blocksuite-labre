import { describe, expect, it } from 'vitest';

import { importWardleySvg } from '../svg-import.js';

/**
 * The words a sketch writes along its axes go with the axes (ADR 0032 §4.4).
 *
 * Why this spec exists: the shape recogniser took the two axis lines as the
 * plot and consumed them, but left the stage labels (Genesis, Custom,
 * Product, Commodity), "Evolution" and the turned "Value chain" as free
 * texts of the sketch, at the picture's scale, on top of the board's own
 * axes (recette 2026-12-04, A9; the host worked around it by matching
 * English and French words in `wardley-sketch.ts`). They are now consumed by
 * WHERE they are written — outside the plot, along an axis — so a map in any
 * language loses them the same way, and a text inside the plot or far from
 * the axes still arrives.
 */

const SKETCH = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="700" viewBox="0 0 1000 700">
  <title>Tea shop</title>
  <line x1="80" y1="620" x2="960" y2="620" stroke="#000" stroke-width="2"/>
  <line x1="80" y1="620" x2="80" y2="40" stroke="#000" stroke-width="2"/>
  <text x="150" y="650" font-size="30">Genesis</text>
  <text x="350" y="650" font-size="30">Custom</text>
  <text x="580" y="650" font-size="30">Product</text>
  <text x="800" y="650" font-size="30">Commodity</text>
  <text x="520" y="690" font-size="30" text-anchor="middle">Evolution</text>
  <text x="50" y="330" font-size="30" text-anchor="middle" transform="rotate(-90 50 330)">Value chain</text>
  <circle cx="700" cy="120" r="8" fill="#fff" stroke="#000"/>
  <text x="715" y="125" font-size="14">Customer</text>
  <circle cx="620" cy="300" r="8" fill="#fff" stroke="#000"/>
  <text x="635" y="305" font-size="14">Cup of tea</text>
  <line x1="700" y1="120" x2="620" y2="300" stroke="#888"/>
  <text x="500" y="20" font-size="14">A remark above the map</text>
</svg>`;

const freeTexts = (source: string) =>
  importWardleySvg(source)
    .elements.filter(props => props.type === 'text' && props.role === undefined)
    .map(props => String(props.text));

describe('a sketch’s axis labels are consumed with its axes', () => {
  it('drops the stages, "Evolution" and the turned "Value chain"', () => {
    const texts = freeTexts(SKETCH);
    for (const word of [
      'Genesis',
      'Custom',
      'Product',
      'Commodity',
      'Evolution',
      'Value chain',
    ]) {
      expect(texts, word).not.toContain(word);
    }
  });

  it('still reads the components, their link and a text away from the axes', () => {
    const result = importWardleySvg(SKETCH);
    expect(result.report.sourceVersion).toBe('SVG (recognised by shape)');
    const names = result.elements
      .filter(props => props.type === 'wardleyNode')
      .map(props => props.text ?? props.name);
    expect(names.length).toBe(2);
    expect(freeTexts(SKETCH)).toContain('A remark above the map');
  });

  it('decides by place, not by words: a French map loses its labels too', () => {
    const french = SKETCH.replace('>Genesis<', '>Genèse<')
      .replace('>Value chain<', '>Chaîne de valeur<')
      .replace('>Evolution<', '>Évolution<');
    const texts = freeTexts(french);
    expect(texts).not.toContain('Genèse');
    expect(texts).not.toContain('Chaîne de valeur');
    expect(texts).not.toContain('Évolution');
  });

  it('reads a label turned about the origin where its turn draws it', () => {
    // `rotate(-90)` about (0, 0) with x = -330, y = 50 draws the label at
    // (50, 330): left of the value-chain axis, though its unturned anchor is
    // nowhere near the drawing.
    const aboutOrigin = SKETCH.replace(
      '<text x="50" y="330" font-size="30" text-anchor="middle" transform="rotate(-90 50 330)">',
      '<text x="-330" y="50" font-size="30" text-anchor="middle" transform="rotate(-90)">'
    );
    expect(freeTexts(aboutOrigin)).not.toContain('Value chain');
  });
});
