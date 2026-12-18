/**
 * The chart's text equivalents read as the editor's table, and its Number
 * parts edit as the editor's text (PO recette Islande 2026-12-17).
 *
 * What it would have caught:
 * - a data table or a row list (contributors, excluded rows) off the table
 *   view's geometry: a row other than 6 + 22 + 6 + a 1px hairline = 35px,
 *   an open button that pushes its row past 34px or moves the title when it
 *   shows, a touch target under 44px, a vertical separator in
 *   that read-only table, bold row titles, headers not at 500 in the
 *   secondary colour, numbers not aligned to the end in tabular figures;
 * - a Number part framed like a selected cell when focused (the ring of
 *   the view or of the app, a hover wash left under the caret), or text
 *   that cannot be selected;
 * - the keyboard ring taken from the buttons along with it.
 *
 * The rules are read from the stylesheets: the test DOM computes no
 * cascade, and these are the declarations the cascade starts from.
 */
import type { CSSResult } from 'lit';
import { describe, expect, it } from 'vitest';

import {
  chartTableStyles,
  ChartViewUI,
} from '../view-presets/chart/chart-view.js';
import { numberDisplayStyles } from '../view-presets/chart/number-display.js';

/**
 * Every run of white space, so a rule reads on one line: matches the gap in
 * "a \n  b", nothing in "ab".
 * https://regex101.com/?regex=%5Cs%2B&testString=a%20%0A%20%20b
 */
const SPACES = /\s+/g;
const flat = (sheet: CSSResult) => sheet.cssText.replace(SPACES, ' ');

/** The declarations of the rule whose selector list is exactly `selector`. */
function rule(sheet: CSSResult, selector: string) {
  const text = flat(sheet);
  const start = text.indexOf(`${selector} {`);
  if (start < 0) throw Error(`No rule for ${selector}`);
  const open = text.indexOf('{', start) + 1;
  return text.slice(open, text.indexOf('}', open));
}

const viewSheets = () =>
  (ChartViewUI.styles as CSSResult[]).map(flat).join(' ');

describe('chart data table, as the table view', () => {
  it('pads every cell 6px around 22px lines over one horizontal hairline', () => {
    expect(rule(chartTableStyles, '.dv-chart-table')).toContain(
      'line-height: var(--data-view-cell-text-line-height, 22px)'
    );
    const cell = rule(
      chartTableStyles,
      '.dv-chart-table th, .dv-chart-table td'
    );
    expect(cell).toContain('padding: 6px;');
    expect(cell).toContain('border: none;');
    expect(cell).toContain('border-bottom: 1px solid');
    expect(cell).toContain('font-weight: 400;');
    const sides = ['border-left', 'border-right', 'border-inline'];
    expect(sides.filter(side => flat(chartTableStyles).includes(side))).toEqual(
      []
    );
  });

  it('heads columns at 500 in the secondary colour, under a top hairline', () => {
    const head = rule(chartTableStyles, '.dv-chart-table thead th');
    expect(head).toContain('font-weight: 500;');
    expect(head).toContain('border-top: 1px solid');
    expect(head).toContain('color: var(--affine-text-secondary-color);');
  });

  it('aligns numbers to the end in tabular figures', () => {
    expect(rule(chartTableStyles, '.dv-chart-table')).toContain(
      'font-variant-numeric: tabular-nums;'
    );
    expect(rule(chartTableStyles, '.dv-chart-table .dv-chart-num')).toContain(
      'text-align: end;'
    );
  });

  it('floats the open button in the title cell, its room kept at rest', () => {
    // 36px = 6 + 24 + 6: a long title wraps before the button, and showing
    // it on hover moves no text.
    const title = rule(chartTableStyles, '.dv-chart-table .dv-chart-opens');
    expect(title).toContain('position: relative;');
    expect(title).toContain('padding-inline-end: 36px;');
    // Out of the flow, 5 + 24 + 5: the row stays 34px plus its hairline.
    const button = rule(chartTableStyles, '.dv-chart-open-point');
    const expected = [
      'position: absolute;',
      'top: 5px;',
      'width: 24px;',
      'height: 24px;',
      'border: 1px solid',
      'background: var(--affine-background-primary-color);',
      'box-shadow: var(--affine-button-shadow);',
      'opacity: 0;',
    ];
    expect(expected.filter(line => !button.includes(line))).toEqual([]);
    expect(
      rule(
        chartTableStyles,
        '.dv-chart-table tr:is(:hover, :focus-within) .dv-chart-open-point'
      )
    ).toContain('opacity: 1;');
  });

  it('shows the open button at rest on a touch screen, a 44px target in a 44px row', () => {
    const touch = flat(chartTableStyles).split('@media (pointer: coarse)')[1];
    expect(touch).toContain(
      '.dv-chart-table tbody :is(th, td) { padding-block: 11px; }'
    );
    expect(touch).toContain('.dv-chart-open-point { top: 10px; opacity: 1; }');
    expect(touch).toContain('inset: -11px;');
  });

  it('gives the row lists the same rows and hairlines', () => {
    const row = rule(chartTableStyles, '.dv-chart-row');
    expect(row).toContain('min-height: 34px;');
    expect(row).toContain('padding: 6px;');
    expect(rule(chartTableStyles, '.dv-chart-rows > li + li')).toContain(
      'border-top: 1px solid'
    );
  });

  it('is one of the view’s stylesheets', () => {
    expect(ChartViewUI.styles).toContain(chartTableStyles);
  });
});

describe('number parts, edited as text', () => {
  it('shows a focused part with its caret alone, above the view’s ring', () => {
    const focused = rule(
      numberDisplayStyles,
      '.dv-chart .dv-chart-number-part[contenteditable]:focus'
    );
    expect(focused).toContain('outline: none;');
    expect(focused).toContain('background-color: transparent;');
    expect(flat(numberDisplayStyles)).toContain(
      '.dv-chart-number-part[contenteditable]:hover:not(:focus)'
    );
    expect(
      rule(numberDisplayStyles, '.dv-chart-number-part[contenteditable]')
    ).toContain('user-select: text;');
  });

  it('keeps the keyboard ring on every button', () => {
    expect(viewSheets()).toContain(
      '.dv-chart :focus-visible { outline: 2px solid'
    );
    // The field's rule is the only one that drops the outline.
    const dropped = flat(numberDisplayStyles).split('outline: none').length - 1;
    expect(dropped).toBe(1);
  });
});
