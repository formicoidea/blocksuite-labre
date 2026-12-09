/**
 * @vitest-environment happy-dom
 *
 * A binding that stops being a `styleMap` loses what the directive applied.
 *
 * What it would have caught (#827): since the directive sets every value
 * through the CSSOM and returns `noChange` (0610ec1aa), Lit's attribute part
 * never records a committed value for it. A template that later hands the same
 * binding `nothing` was compared with the part's initial `nothing`, found
 * unchanged, and the style stayed on the element: the connector label editor
 * kept its `rich-text` absolute once a character was typed, and the label
 * wrapped one letter per line. `undefined` cleared it once, then the second
 * round compared `undefined` with `undefined` and kept it too.
 */
import { html, nothing, render } from 'lit';
import { describe, expect, test } from 'vitest';

import { styleMap } from '../lit/style-map.js';

const OFF_VALUES = [
  ['nothing', nothing],
  ['undefined', undefined],
  ['an empty string', ''],
] as const;

function mount() {
  const container = document.createElement('div');
  document.body.append(container);
  const draw = (style: unknown) =>
    render(html`<div style=${style}></div>`, container);
  const element = () => container.querySelector('div') as HTMLDivElement;
  return { draw, element };
}

describe('styleMap leaving its binding', () => {
  test.each(OFF_VALUES)(
    'a binding switched to %s clears the applied style',
    (_name, off) => {
      const { draw, element } = mount();
      draw(styleMap({ position: 'absolute', left: 0 }));
      expect(element().style.position).toBe('absolute');

      draw(off);

      expect(element().style.position).toBe('');
      expect(element().style.left).toBe('');
    }
  );

  test.each(OFF_VALUES)(
    'the second round off %s clears it as well',
    (_name, off) => {
      const { draw, element } = mount();
      draw(styleMap({ position: 'absolute' }));
      draw(off);
      draw(styleMap({ position: 'absolute' }));
      expect(element().style.position).toBe('absolute');

      draw(off);

      expect(element().style.position).toBe('');
    }
  );

  // The database table's focus box: `focus ? styleMap({...}) : undefined`.
  test('a focus box shown twice is hidden twice', () => {
    const { draw, element } = mount();
    const focus = () => styleMap({ display: 'block', left: '4px' });
    draw(undefined);
    draw(focus());
    draw(undefined);
    draw(focus());
    draw(undefined);

    expect(element().style.display).toBe('');
    expect(element().style.left).toBe('');
  });

  test('a binding that starts off and turns on applies the style', () => {
    const { draw, element } = mount();
    draw(nothing);
    draw(styleMap({ position: 'absolute' }));

    expect(element().style.position).toBe('absolute');
  });

  test('a styleMap kept in place drops only the keys it no longer has', () => {
    const { draw, element } = mount();
    draw(styleMap({ position: 'absolute', left: '1px' }));
    draw(styleMap({ left: '2px' }));

    expect(element().style.position).toBe('');
    expect(element().style.left).toBe('2px');
  });
});
