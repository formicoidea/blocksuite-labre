import { filterIcons, getIcons } from '@labre/affine-components/icon-picker';
import { render, type TemplateResult } from 'lit';
import { describe, expect, it } from 'vitest';

import { createIcon } from '../core/utils/uni-icon.js';
import { viewIconOf } from '../core/view/data-view.js';
import {
  chartIcon,
  chartIconComponent,
  chartIconVariant,
  chartNavigationIcon,
  chartTypeIcon,
} from '../view-presets/chart/chart-icons.js';
import type { ChartSettings } from '../view-presets/chart/define.js';
import { chartViewMeta } from '../view-presets/chart/renderer.js';
import { CHART_TYPES } from '../view-presets/chart/settings.js';
import { viewPresets } from '../view-presets/index.js';

/**
 * A chart view's icon (recette 2026-12-17): every tab and the "N more" menu
 * showed the generic pie sector, whatever the chart, and the type menu had
 * no icon at all.
 *
 * What it would have caught:
 * - two chart types, or two map displays, drawn alike (13 types, 3 maps);
 * - a drawing that hardcodes a colour or a `style` attribute (a CSP report
 *   on a host without `style-src-attr`) instead of following `currentColor`;
 * - a tab whose icon stays on the type it was created with after a retype;
 * - a new component per redraw, which remounts the icon on every change;
 * - a stored type this reader does not know breaking the tab instead of
 *   falling back to the chart icon;
 * - another preset's icon going through the chart's hook.
 */
const markup = (template: TemplateResult) => {
  const host = document.createElement('div');
  render(template, host);
  return host.querySelector('svg')?.outerHTML ?? '';
};

const count = { measure: { operation: 'count-all' } } as const;
const settingsOf = (patch: Record<string, unknown>) =>
  ({ version: 1, ...count, ...patch }) as unknown as ChartSettings;

/** Every stored type: one figure, axes, parts, positions, flows and links. */
const STORED_TYPES = 13;

const EDITOR_ICONS = new Set<string>(['number', 'pie', 'map']);

const VARIANTS = [
  ...CHART_TYPES,
  'bar-horizontal',
  'map-clusters',
  'map-pies',
] as const;

describe('chart icons', () => {
  it('draws the 13 types and their variants each differently', () => {
    expect(CHART_TYPES).toHaveLength(STORED_TYPES);
    const drawings = VARIANTS.map(type => markup(chartTypeIcon(type)));
    expect(new Set(drawings).size).toBe(VARIANTS.length);
  });

  it('uses the exact same drawings in the icon picker and in navigation', () => {
    const picker = filterIcons(getIcons(), 'graphique');
    const drawings = picker.map(icon => markup(icon.render()));
    expect(drawings.sort()).toEqual(
      VARIANTS.map(type => markup(chartTypeIcon(type))).sort()
    );
  });

  it.each(VARIANTS)(
    '%s follows currentColor, at the size of its text',
    type => {
      const drawing = markup(chartTypeIcon(type));
      expect(drawing).toContain('currentColor');
      expect(drawing).toContain('viewBox="0 0 24 24"');
      expect(drawing).not.toContain('#');
      // The editor's own icons carry theirs; an original drawing sets none.
      const editorIcon = EDITOR_ICONS.has(type);
      expect(drawing.includes(' style="')).toBe(editorIcon);
    }
  );

  // Recette 2026-12-17: the chart lays its boxes horizontally, the icon too.
  it('draws the boxplot horizontally, its two boxes wider than tall', () => {
    const host = document.createElement('div');
    render(chartTypeIcon('boxplot'), host);
    const boxes = [...host.querySelectorAll('rect')];
    const wide = boxes.filter(
      box =>
        Number(box.getAttribute('width')) > Number(box.getAttribute('height'))
    );
    expect(boxes).not.toHaveLength(0);
    expect(wide).toEqual(boxes);
  });

  it('gives a host listing raw views the same drawing and updates in place', () => {
    const host = document.createElement('span');
    const chart = chartNavigationIcon({
      type: 'map',
      mapDisplay: { mode: 'pies' },
    });
    expect(chart?.variant).toBe('map-pies');
    chart?.mount(host);
    expect(host.querySelector('svg')?.outerHTML).toBe(
      markup(chartTypeIcon('map-pies'))
    );
    chart?.mount(null);
    chartNavigationIcon({ type: 'line' })?.mount(host);
    expect(host.querySelectorAll('svg')).toHaveLength(1);
    expect(host.querySelector('svg')?.outerHTML).toBe(
      markup(chartTypeIcon('line'))
    );
    for (const raw of [
      null,
      'line',
      { type: 'constructor' },
      { type: { toString: 0 } },
    ]) {
      expect(chartNavigationIcon(raw)).toBeUndefined();
    }
  });

  it('tells the stored variants apart', () => {
    expect(chartIconVariant(settingsOf({ type: 'bar', groupBy: 'a' }))).toBe(
      'bar'
    );
    expect(
      chartIconVariant(
        settingsOf({ type: 'bar', groupBy: 'a', orientation: 'horizontal' })
      )
    ).toBe('bar-horizontal');
    const map = (mapDisplay?: object) =>
      settingsOf({
        type: 'map',
        latitudeId: 'y',
        longitudeId: 'x',
        mapDisplay,
      });
    expect(chartIconVariant(map())).toBe('map');
    expect(chartIconVariant(map({ mode: 'points' }))).toBe('map');
    expect(chartIconVariant(map({ mode: 'clusters' }))).toBe('map-clusters');
    expect(chartIconVariant(map({ mode: 'pies' }))).toBe('map-pies');
  });

  it('falls back to the chart icon for no settings or an unknown type', () => {
    const generic = markup(chartIcon(undefined));
    expect(chartIconVariant(settingsOf({ type: 'gantt' }))).toBeUndefined();
    expect(markup(chartIcon(settingsOf({ type: 'gantt' })))).toBe(generic);
    expect(chartIconComponent(settingsOf({ type: 'gantt' }))).toBeUndefined();
    expect(markup(chartIcon(settingsOf({ type: 'pie' })))).toBe(generic);
  });

  it('mounts one component per drawing, a new one when the type changes', () => {
    const donut = chartIconComponent(settingsOf({ type: 'donut' }));
    expect(donut).toBeDefined();
    expect(
      chartIconComponent(settingsOf({ type: 'donut', legend: false }))
    ).toBe(donut);
    expect(chartIconComponent(settingsOf({ type: 'sankey' }))).not.toBe(donut);
  });
});

describe('viewIconOf', () => {
  const data = (mode: string, extra: object = {}) => ({
    id: 'v',
    name: 'View',
    mode,
    ...extra,
  });

  it("a chart view's icon follows its stored type", () => {
    const chord = viewIconOf(
      chartViewMeta,
      data('chart', { chart: settingsOf({ type: 'chord' }) })
    );
    expect(chord).toBe(chartIconComponent(settingsOf({ type: 'chord' })));
    const quadrant = viewIconOf(
      chartViewMeta,
      data('chart', { chart: settingsOf({ type: 'quadrant' }) })
    );
    expect(quadrant).not.toBe(chord);
  });

  it('keeps the preset icon for a chart without settings', () => {
    expect(viewIconOf(chartViewMeta, data('chart'))).toBe(
      chartViewMeta.renderer.icon
    );
  });

  it("keeps every other preset's own icon", () => {
    const others = Object.values(viewPresets).filter(
      meta => meta !== chartViewMeta
    );
    expect(others.map(meta => meta.renderer.viewIcon)).toEqual(
      others.map(() => undefined)
    );
    expect(others.map(meta => viewIconOf(meta, data(meta.type)))).toEqual(
      others.map(meta => meta.renderer.icon)
    );
  });

  it("keeps a host preset's custom icon, and the bare meta without data", () => {
    const icon = createIcon('DatabaseKanbanViewIcon');
    const custom = { renderer: { icon, viewIcon: () => undefined } };
    expect(viewIconOf(custom as never, data('custom'))).toBe(icon);
    expect(viewIconOf(chartViewMeta, undefined)).toBe(
      chartViewMeta.renderer.icon
    );
    expect(viewIconOf(undefined, data('table'))).toBeUndefined();
  });
});
