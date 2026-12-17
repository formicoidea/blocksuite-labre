import { ChartPanelIcon } from '@blocksuite/icons/lit';
import { chartGlyphs } from '@labre/affine-components/icon-picker';
import type { UniComponent } from '@labre/affine-shared/types';
import { render, type TemplateResult } from 'lit';

import { defineUniComponent } from '../../core/utils/uni-component/uni-component.js';
import type { ChartSettings } from './define.js';
import type { ChartType } from './settings.js';

/**
 * One drawing per chart type, plus the variants a stored setting makes worth
 * telling apart (bar orientation, the map's three displays). The editor's own
 * icon where one exists, otherwise an original 24px glyph in the same weight
 * (1.5 strokes, solid masses, `currentColor`), legible at 16px. ECharts ships
 * no public icon set, and the chart library is never imported for a picture.
 */
export type ChartIconVariant =
  | ChartType
  | 'bar-horizontal'
  | 'map-clusters'
  | 'map-pies';

const DRAWINGS: Record<ChartIconVariant, () => TemplateResult> = chartGlyphs;

/**
 * The drawing a view's settings call for: its type, or the type's variant.
 * `undefined` for a type this reader does not know (a newer writer's): the
 * caller falls back to the generic chart icon.
 */
export function chartIconVariant(
  settings: ChartSettings | undefined
): ChartIconVariant | undefined {
  if (
    !settings ||
    typeof settings.type !== 'string' ||
    !Object.hasOwn(DRAWINGS, settings.type)
  )
    return;
  if (settings.type === 'bar' && settings.orientation === 'horizontal') {
    return 'bar-horizontal';
  }
  if (settings.type === 'map') {
    const mode = settings.mapDisplay?.mode;
    if (mode === 'clusters') return 'map-clusters';
    if (mode === 'pies') return 'map-pies';
  }
  return settings.type;
}

/** The icon of a chart type, as the type menu lists it. */
export const chartTypeIcon = (type: ChartIconVariant): TemplateResult =>
  DRAWINGS[type]();

/** The icon of a chart's settings; the generic chart icon when unset. */
export const chartIcon = (settings: ChartSettings | undefined) => {
  const variant = chartIconVariant(settings);
  return variant ? DRAWINGS[variant]() : ChartPanelIcon();
};

/**
 * A host listing stored views can reuse the tab icon without mounting a view.
 * The key is stable across renames and unrelated chart edits. Only the chosen
 * variant is retained, no settings or documents. The host owns the container.
 */
export function chartNavigationIcon(settings: unknown) {
  if (typeof settings !== 'object' || settings === null) return;
  const variant = chartIconVariant(settings as ChartSettings);
  if (!variant) return;
  return {
    variant,
    mount: (host: HTMLElement | null) => {
      if (host) render(chartTypeIcon(variant), host);
    },
  };
}

// One component per drawing, made once: a tab re-renders on every settings
// change and `uni-lit` remounts only when the component itself changes.
const components = new Map<ChartIconVariant, UniComponent>();

/** What a views bar mounts for a chart view: changes with its settings. */
export function chartIconComponent(
  settings: ChartSettings | undefined
): UniComponent | undefined {
  const variant = chartIconVariant(settings);
  if (!variant) return;
  let component = components.get(variant);
  if (!component) {
    component = defineUniComponent(() =>
      chartTypeIcon(variant)
    ) as UniComponent;
    components.set(variant, component);
  }
  return component;
}
