import type {
  MenuConfig,
  PopupTarget,
} from '@labre/affine-components/context-menu';
import { LoadingIcon } from '@labre/affine-components/icons';
import { ICON_COLORS } from '@labre/affine-components/icon-picker';
import type {
  ChromeWording,
  TranslationParams,
} from '@labre/affine-shared/services';
import { formatLocale } from '@labre/affine-shared/services';
import {
  InfoIcon,
  LocateIcon,
  MinusIcon,
  PlusIcon,
} from '@blocksuite/icons/lit';
import { computed, signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, type TemplateResult, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import { resolveChartPoint } from '../../core/chart/index.js';
import type {
  ChartExclusion,
  ChartPoint,
  ChartResult,
} from '../../core/chart/types.js';
import { t } from '../../core/logical/type-presets.js';
import { type Wording, wordingOf } from '../../core/utils/wording.js';
import { createUniComponentFromWebComponent } from '../../core/utils/uni-component/uni-component.js';
import {
  flatOpenButtonStyles,
  FlatViewUI,
  FlatViewUILogic,
} from '../flat/flat-view-ui.js';
import { chartSettingsEntry } from './chart-config.js';
import type { ChartSettings, ChartSingleView } from './define.js';
import {
  type ChartEngine,
  type ChartInstance,
  loadChartEngine,
} from './echarts-loader.js';
import {
  type ChartColors,
  chartOption,
  chartPointIndex,
  chartPointPosition,
  navigateMap,
} from './echarts-option.js';
import { attachMapZoom } from './map-navigation.js';
import {
  type ChartField,
  type ChartFieldKind,
  CHART_TYPE_WORDINGS,
  keepSplit,
  readerTimeZone,
  retarget,
} from './settings.js';
import { thresholdFormStyles } from './threshold-form.js';
import {
  CHART_CLOSE_ROWS,
  CHART_EXCLUDED,
  CHART_EXCLUDED_INVALID_DATE,
  CHART_EXCLUDED_INVALID_LATITUDE,
  CHART_EXCLUDED_INVALID_LONGITUDE,
  CHART_EXCLUDED_MISSING_DATE,
  CHART_EXCLUDED_MISSING_LATITUDE,
  CHART_EXCLUDED_MISSING_LONGITUDE,
  CHART_HELP,
  CHART_HELP_BODY,
  CHART_HIDE_DATA,
  CHART_LATITUDE,
  CHART_LONGITUDE,
  CHART_MAP_CREDIT,
  CHART_MAP_HINT,
  CHART_MAP_NAVIGATION,
  CHART_MAP_RECENTER,
  CHART_MAP_ZOOM_IN,
  CHART_MAP_ZOOM_OUT,
  CHART_NO,
  CHART_NO_VALUE,
  CHART_OPEN_ROW,
  CHART_OPEN_ROWS,
  CHART_SINGLE_ROW_POINT,
  CHART_POINT,
  CHART_RETRY,
  CHART_ONE_ROW,
  CHART_ROWS_COUNT,
  CHART_ROWS_OF,
  CHART_SHOW_DATA,
  CHART_SHOW_MORE,
  CHART_STATE_CONFIGURATION,
  CHART_STATE_DONUT,
  CHART_STATE_EMPTY,
  CHART_STATE_ERROR,
  CHART_STATE_INCOMPLETE,
  CHART_STATE_LOADING,
  CHART_STATE_RENDER,
  CHART_STATE_TOO_MANY,
  CHART_STATE_UNAVAILABLE,
  CHART_SERIES_POINT,
  CHART_SERIES_TWIN,
  CHART_SINGLE_POINT_SUMMARY,
  CHART_SPLIT_SUMMARY,
  CHART_SUMMARY,
  CHART_TABLE_CATEGORY,
  CHART_TABLE_MISSING,
  CHART_TABLE_ROWS,
  CHART_TABLE_SERIES,
  CHART_TABLE_VALUE,
  CHART_THRESHOLD_DROPPED,
  CHART_UNNAMED_THRESHOLD,
  CHART_THRESHOLD_ROW,
  CHART_UNTITLED,
  CHART_USE_BARS,
  CHART_YES,
} from './translations.js';

type Ready = Extract<ChartResult, { status: 'ready' | 'empty' }>;
type Failed = Exclude<ChartResult, Ready>;

/** Rows listed at once under a point; "Show more" adds as many. */
const ROWS_PAGE = 50;
const FRACTION_DIGITS = 2;
/** A stored coordinate read back whole: 10 decimals is ~0.01 mm (P4 recette). */
const COORDINATE_DIGITS = 10;
/** Label, value, rows; plus the empty-values column when a point has any. */
const COLUMNS = 3;
const COLUMNS_WITH_MISSING = 4;

function unawaitedDraw(ui: { drawOrReport(): Promise<void> }) {
  // Settled inside: drawOrReport never rejects.
  void ui.drawOrReport();
}

/** What the renderer is asked to draw at most, past which D3 asks for a broader grouping. */

const EXCLUSION_WORDINGS: Record<ChartExclusion['reason'], ChromeWording> = {
  'missing-date': CHART_EXCLUDED_MISSING_DATE,
  'invalid-date': CHART_EXCLUDED_INVALID_DATE,
  'missing-latitude': CHART_EXCLUDED_MISSING_LATITUDE,
  'invalid-latitude': CHART_EXCLUDED_INVALID_LATITUDE,
  'missing-longitude': CHART_EXCLUDED_MISSING_LONGITUDE,
  'invalid-longitude': CHART_EXCLUDED_INVALID_LONGITUDE,
};

function kindOf(view: ChartSingleView, id: string): ChartFieldKind | undefined {
  const type = view.propertyGetOrCreate(id).dataType$.value;
  if (!type) return;
  if (t.number.is(type)) return 'number';
  if (t.date.is(type)) return 'date';
  if (t.boolean.is(type)) return 'boolean';
  if (t.tag.is(type)) return 'tag';
  return;
}

/**
 * The chart preset's logic. Mouse and keyboard reach a point the same way,
 * `openPoint`, which re-resolves the key against the current result: an
 * index may change with a sort or a correction (§6, contract 4). One row
 * opens; an aggregate lists its contributors, never one row picked for it.
 */
export class ChartViewUILogic extends FlatViewUILogic<ChartSingleView> {
  renderer = createUniComponentFromWebComponent(ChartViewUI);

  readonly showData$ = signal(false);
  readonly showHelp$ = signal(false);
  readonly activeIndex$ = signal<number | undefined>(undefined);
  readonly openKey$ = signal<string | undefined>(undefined);
  readonly rowsShown$ = signal(ROWS_PAGE);
  readonly notice$ = signal<ChromeWording | undefined>(undefined);

  /** Every property a chart can read, hidden ones included. */
  readonly fields$ = computed((): (ChartField & { name: string })[] =>
    this.view.propertiesRaw$.value.flatMap(property => {
      const kind = kindOf(this.view, property.id);
      return kind
        ? [{ id: property.id, kind, name: property.name$.value }]
        : [];
    })
  );

  /**
   * Read by the view settings (`PresetViewSettings`): the chart's
   * configuration beside "Layout", and no grouping nor row colours, which a
   * chart draws nothing with.
   */
  readonly unusedSettings = ['group', 'color-rules'] as const;

  viewSettingItems(
    target: PopupTarget,
    reopen: () => void,
    wording: Wording
  ): MenuConfig[] {
    if (this.view.readonly$.peek()) return [];
    return [chartSettingsEntry(target, this, reopen, wording)];
  }

  toggleHelp = () => {
    this.showHelp$.value = !this.showHelp$.peek();
  };

  toggleData = () => {
    this.showData$.value = !this.showData$.peek();
  };

  apply(settings: ChartSettings) {
    this.notice$.value = undefined;
    this.view.settingsSet(keepSplit(settings));
  }

  retype(type: ChartSettings['type']) {
    const next = retarget(
      this.view.settings$.peek(),
      type,
      this.fields$.peek(),
      readerTimeZone(),
      this.view.hasReadings$.peek()
    );
    if (!next.settings) return;
    this.view.settingsSet(next.settings);
    this.notice$.value = next.thresholdDropped
      ? CHART_THRESHOLD_DROPPED
      : undefined;
  }

  /**
   * The engine recalculates on activation (access and order may have moved
   * since the drawing): a key no longer readable opens nothing.
   */
  openPoint = (key: string) => {
    const query = this.view.query$.peek();
    const point = query
      ? resolveChartPoint(
          this.view,
          query,
          key,
          this.view.readingsSource.chartReadings?.()
        )
      : undefined;
    if (!point) return;
    const [only] = point.rowIds;
    if (point.rowIds.length === 1 && only) {
      this.openRowAt(only, point.readingId);
      return;
    }
    this.rowsShown$.value = ROWS_PAGE;
    this.openKey$.value = key;
  };

  /** A reading's point opens the row at that reading when the host can (D5). */
  openRowAt = (rowId: string, readingId?: string) => {
    const source = this.view.readingsSource;
    if (readingId && source.openChartReading) {
      source.openChartReading(readingId, rowId);
      return;
    }
    this.openRow(rowId);
  };

  rowTitle(rowId: string): string | undefined {
    const title = this.view.propertiesRaw$
      .peek()
      .find(property => property.type$.value === 'title');
    const value = title?.cellGetOrCreate(rowId).jsonValue$.value;
    return typeof value === 'string' && value.trim() ? value : undefined;
  }
}

/**
 * A CSS variable with an optional fallback, the shape ICON_COLORS stores:
 * matches 'var(--x, #c83030)' and 'var(--x)', rejects '#c83030' and 'red'.
 * https://regex101.com/?regex=%5Evar%5C((--%5B%5Cw-%5D%2B)%5Cs*(%3F%3A%2C%5Cs*(.%2B))%3F%5C)%24&testString=var(--x%2C%20%23c83030)
 */
const VAR = /^var\((--[\w-]+)\s*(?:,\s*(.+))?\)$/;

/** A canvas reads no CSS variable: resolve one, its fallback last. */
export function resolveColor(element: Element, value: string): string {
  const match = VAR.exec(value.trim());
  if (!match) return value;
  const [, name, fallback] = match;
  const resolved = name
    ? getComputedStyle(element).getPropertyValue(name).trim()
    : '';
  if (resolved) return resolved;
  return fallback ? resolveColor(element, fallback) : value;
}

/** The icon palette from `accent`, grey left out: it reads as disabled. */
function seriesColors(element: Element, accent: string | undefined) {
  const palette = ICON_COLORS.filter(color => color.name !== 'grey');
  const start = Math.max(
    0,
    palette.findIndex(color => color.name === (accent ?? 'blue'))
  );
  return [...palette.slice(start), ...palette.slice(0, start)].map(color =>
    resolveColor(element, color.value)
  );
}

const paletteValue = (name: string | undefined) =>
  ICON_COLORS.find(color => color.name === name)?.value ??
  'var(--affine-v2-block-callout-icon-red, #c83030)';

export class ChartViewUI extends FlatViewUI<ChartViewUILogic> {
  static override styles = [
    flatOpenButtonStyles,
    css`
      dv-chart-view-ui {
        display: block;
      }

      .dv-chart {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 4px 0 8px;
        font-size: var(--data-view-cell-text-size);
        color: var(--affine-text-primary-color);
      }

      .dv-chart-reading {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }

      .dv-chart-chip,
      .dv-chart-link,
      .dv-chart-icon {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border-radius: 4px;
        background: transparent;
        font: inherit;
        cursor: pointer;
      }

      /* An action of a state (retry, show as bars): a bordered button. */
      .dv-chart-chip {
        min-height: 28px;
        padding: 0 8px;
        border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        color: inherit;
      }

      /* A reading aid, as the editor's toolbar texts: quiet, borderless,
         24px, the hover wash only (P4 recette 2026-12-16). */
      .dv-chart-link {
        min-height: 24px;
        padding: 0 6px;
        border: none;
        font-size: var(--affine-font-xs, 12px);
        line-height: 20px;
        color: var(--affine-text-secondary-color);
      }

      .dv-chart-figure {
        position: relative;
      }

      /* Floating chrome over the map: the editor's zoom toolbar (panel,
         hairline, shadow, 28px icon buttons). */
      .dv-chart-zoom {
        position: absolute;
        top: 8px;
        right: 8px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 4px;
        border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        border-radius: 8px;
        background: var(
          --affine-background-overlay-panel-color,
          var(--affine-background-primary-color)
        );
        box-shadow: var(--affine-shadow-1);
      }

      .dv-chart-icon {
        justify-content: center;
        width: 28px;
        height: 28px;
        padding: 0;
        border: none;
        color: var(--affine-icon-color);
      }

      .dv-chart-chip svg,
      .dv-chart-link svg {
        width: 16px;
        height: 16px;
      }

      .dv-chart-icon svg {
        width: 20px;
        height: 20px;
      }

      .dv-chart-note {
        margin: 0;
        color: var(--affine-text-secondary-color);
      }

      .dv-chart-canvas {
        width: 100%;
        height: 320px;
        border-radius: 8px;
      }

      /* A world needs room (P4 recette): the outline keeps its proportions,
         the plate grows with the window between a phone and a wide screen. */
      .dv-chart-canvas[data-type='map'] {
        height: clamp(400px, 60vh, 720px);
      }

      .dv-chart-number {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 16px 4px;
      }

      .dv-chart-number-value {
        font-size: 40px;
        line-height: 48px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }

      .dv-chart-state {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        padding: 24px 4px;
        color: var(--affine-text-secondary-color);
      }

      .dv-chart-state svg {
        width: 20px;
        height: 20px;
      }

      .dv-chart-panel {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 8px;
        border: 1px solid ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        border-radius: 8px;
      }

      .dv-chart-panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-weight: 500;
      }

      .dv-chart-rows {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .dv-chart-row {
        display: flex;
        width: 100%;
        min-height: 28px;
        align-items: center;
        padding: 0 4px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
      }

      .dv-chart-row-reason {
        margin-inline-start: auto;
        color: var(--affine-text-secondary-color);
      }

      .dv-chart-table {
        width: 100%;
        border-collapse: collapse;
        font-variant-numeric: tabular-nums;
      }

      .dv-chart-table caption {
        text-align: start;
        padding: 4px;
        color: var(--affine-text-secondary-color);
      }

      .dv-chart-table th,
      .dv-chart-table td {
        padding: 4px 8px;
        border-bottom: 1px solid
          ${unsafeCSS(cssVarV2.layer.insideBorder.border)};
        text-align: start;
      }

      .dv-chart-table td.dv-chart-num {
        text-align: end;
      }

      .dv-chart-live {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      .dv-chart :focus-visible {
        outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
        outline-offset: 2px;
      }

      .dv-chart button:disabled {
        cursor: default;
        opacity: 0.5;
      }

      @media (hover: hover) {
        .dv-chart-chip:hover,
        .dv-chart-link:not(:disabled):hover,
        .dv-chart-icon:hover,
        .dv-chart-row:hover {
          background-color: var(--affine-hover-color);
        }

        .dv-chart-link:not(:disabled):hover {
          color: var(--affine-text-primary-color);
        }
      }

      @media (pointer: coarse) {
        .dv-chart-chip,
        .dv-chart-link,
        .dv-chart-row {
          min-height: 44px;
        }

        .dv-chart-icon {
          width: 44px;
          height: 44px;
        }
      }
    `,
    thresholdFormStyles,
  ];

  private instance: ChartInstance | undefined;
  private detachMapZoom?: () => void;
  private instanceHost: HTMLElement | undefined;
  private drawn: unknown[] = [];
  /** What the canvas shows: a click's series and index are read against it. */
  private shown: Ready | undefined;
  private names: { result: Ready; labels: Map<string, string> } | undefined;
  private resizeObserver: ResizeObserver | undefined;
  private readonly renderFailed$ = signal(false);
  private readonly mapCredit$ = signal<string | undefined>(undefined);

  override connectedCallback() {
    super.connectedCallback();
    this.dataset.testid = 'dv-chart-view';
    this.disposables.add(() => this.disposeChart());
  }

  protected override get view(): ChartSingleView {
    return this.logic.view;
  }

  /** The flat views' wording, with `{{name}}` placeholders filled. */
  private say(pair: ChromeWording, params?: TranslationParams) {
    return wordingOf(this.std)(pair, params);
  }

  private get locale() {
    return this.std ? formatLocale(this.std) : 'en-US';
  }

  private format = (value: number) =>
    new Intl.NumberFormat(this.locale, {
      maximumFractionDigits: FRACTION_DIGITS,
    }).format(value);

  private formatCoordinate = (value: number) =>
    new Intl.NumberFormat(this.locale, {
      maximumFractionDigits: COORDINATE_DIGITS,
    }).format(value);

  private formatX(result: Ready) {
    if (result.axisKind === 'relative') return this.format;
    const date = new Intl.DateTimeFormat(this.locale, {
      dateStyle: 'medium',
      timeZone: result.timeZone,
    });
    return (x: number) => date.format(x);
  }

  private labelOf(result: Ready) {
    const formatX = this.formatX(result);
    return (point: ChartPoint): string => {
      if (point.label != null) return point.label;
      if (point.category === true) return this.say(CHART_YES);
      if (point.category === false) return this.say(CHART_NO);
      if (point.x !== undefined) return formatX(point.x);
      const [only] = point.rowIds;
      if (point.coordinates && only) {
        return this.logic.rowTitle(only) ?? this.say(CHART_UNTITLED);
      }
      return this.say(CHART_NO_VALUE);
    };
  }

  /**
   * A line per row named by its row's title, never its id; two rows of the
   * same title numbered, so the legend, the table and the announcements
   * tell them apart alike.
   */
  private seriesLabels(result: Ready): Map<string, string> {
    if (this.names?.result === result) return this.names.labels;
    const ids = new Set(result.points.flatMap(point => point.seriesId ?? []));
    const seen = new Map<string, number>();
    const labels = new Map(
      [...ids].map(id => {
        const title = this.logic.rowTitle(id) ?? this.say(CHART_UNTITLED);
        const count = (seen.get(title) ?? 0) + 1;
        seen.set(title, count);
        const name =
          count === 1 ? title : this.say(CHART_SERIES_TWIN, { title, count });
        return [id, name] as const;
      })
    );
    this.names = { result, labels };
    return labels;
  }

  private seriesLabelOf(result: Ready) {
    const labels = this.seriesLabels(result);
    return (rowId: string) =>
      labels.get(rowId) ??
      this.logic.rowTitle(rowId) ??
      this.say(CHART_UNTITLED);
  }

  private valueText(value: number | null) {
    return value == null ? '—' : this.format(value);
  }

  private disposeChart() {
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.detachMapZoom?.();
    this.detachMapZoom = undefined;
    this.instance?.dispose();
    this.instance = undefined;
    this.instanceHost = undefined;
    this.drawn = [];
  }

  override updated() {
    unawaitedDraw(this);
  }

  /** Lit's `updated` is synchronous: the draw reports its own failure. */
  async drawOrReport() {
    try {
      await this.draw();
    } catch {
      this.renderFailed$.value = true;
    }
  }

  private colors(
    host: HTMLElement,
    settings: ChartSettings | undefined
  ): ChartColors {
    const threshold =
      settings && 'threshold' in settings
        ? settings.threshold?.accent
        : undefined;
    return {
      series: seriesColors(host, settings?.accent),
      threshold: resolveColor(host, paletteValue(threshold)),
      text: resolveColor(host, 'var(--affine-text-primary-color, #121212)'),
      secondaryText: resolveColor(
        host,
        'var(--affine-text-secondary-color, #8e8d91)'
      ),
      line: resolveColor(host, 'var(--affine-border-color, #e3e2e4)'),
      area: resolveColor(
        host,
        'var(--affine-background-secondary-color, #f4f4f5)'
      ),
    };
  }

  private async draw() {
    const host = this.querySelector<HTMLElement>('.dv-chart-canvas');
    const result = this.view.result$.peek();
    const settings = this.view.settings$.peek();
    if (!host || (result.status !== 'ready' && result.status !== 'empty')) {
      this.disposeChart();
      return;
    }
    // Same result, same settings, same element: nothing to redraw.
    const inputs = [result, settings, host];
    if (inputs.every((input, index) => input === this.drawn[index])) return;
    this.drawn = inputs;
    const engine = await loadChartEngine();
    const worldMap =
      result.type === 'map' ? await this.worldMap(engine) : undefined;
    this.mapCredit$.value = worldMap?.credit;
    const option = chartOption({
      worldMap: worldMap?.name,
      result,
      orientation:
        settings && 'orientation' in settings
          ? settings.orientation
          : undefined,
      labels: settings?.labels,
      legend: settings?.legend,
      colors: this.colors(host, settings),
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      labelOf: this.labelOf(result),
      seriesLabelOf: this.seriesLabelOf(result),
      format: this.format,
      formatX: this.formatX(result),
    });
    if (!option) return;
    // A newer draw started while this one awaited: it owns the instance.
    if (!host.isConnected || this.drawn !== inputs) return;
    if (this.instanceHost !== host) {
      this.disposeChart();
      this.drawn = inputs;
      const instance = engine.init(host);
      // A line per row draws one series each: a point is (series, index).
      instance.on('click', ({ seriesIndex, dataIndex }) => {
        const shown = this.shown;
        if (!shown) return;
        const index = chartPointIndex(shown, seriesIndex ?? 0, dataIndex);
        const key = shown.points[index]?.key;
        if (key) this.logic.openPoint(key);
      });
      this.resizeObserver = new ResizeObserver(() => instance.resize());
      this.resizeObserver.observe(host);
      this.instance = instance;
      this.instanceHost = host;
    }
    this.shown = result;
    this.detachMapZoom?.();
    this.detachMapZoom = undefined;
    this.instance?.setOption(option, true);
    if (worldMap && this.instance) {
      this.detachMapZoom = attachMapZoom(host, this.instance);
    }
    this.renderFailed$.value = false;
  }

  /** Settled inside, never rejects. */
  private async focusContributors() {
    try {
      await this.updateComplete;
      this.querySelector<HTMLElement>(
        '[data-testid="dv-chart-contributors"] .dv-chart-row'
      )?.focus();
    } catch {
      // Detached meanwhile: nothing to focus.
    }
  }

  /** The outline is a nicety: without it, points still draw on a graticule. */
  private async worldMap(engine: ChartEngine) {
    try {
      return await engine.loadWorldMap();
    } catch {
      return undefined;
    }
  }

  private readonly onCanvasKeydown = (event: KeyboardEvent) => {
    const result = this.view.result$.value;
    if (result.status !== 'ready') return;
    const count = result.points.length;
    const current = this.logic.activeIndex$.value;
    const steps: Record<string, () => number | undefined> = {
      ArrowRight: () => ((current ?? -1) + 1) % count,
      ArrowDown: () => ((current ?? -1) + 1) % count,
      ArrowLeft: () => ((current ?? count) - 1 + count) % count,
      ArrowUp: () => ((current ?? count) - 1 + count) % count,
      Home: () => 0,
      End: () => count - 1,
    };
    const step = steps[event.key];
    if (step && count) {
      event.preventDefault();
      const next = step();
      if (next === undefined) return;
      // The same (series, index) a click reports: a line per row is a series each.
      if (current !== undefined) {
        this.instance?.dispatchAction({
          type: 'downplay',
          ...chartPointPosition(result, current),
        });
      }
      this.instance?.dispatchAction({
        type: 'highlight',
        ...chartPointPosition(result, next),
      });
      this.logic.activeIndex$.value = next;
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && current !== undefined) {
      event.preventDefault();
      const point = result.points[current];
      if (!point) return;
      this.logic.openPoint(point.key);
      // The list just opened is where the keyboard goes next.
      if (this.logic.openKey$.peek() === point.key) {
        void this.focusContributors();
      }
      return;
    }
    if (event.key === 'Escape' && this.logic.openKey$.value) {
      event.preventDefault();
      this.logic.openKey$.value = undefined;
    }
  };

  private pointText(result: Ready, point: ChartPoint) {
    if (point.seriesId !== undefined) {
      return this.say(CHART_SERIES_POINT, {
        series: this.seriesLabelOf(result)(point.seriesId),
        label: this.labelOf(result)(point),
        value: this.valueText(point.value),
      });
    }
    return this.say(
      point.rowIds.length === 1 ? CHART_SINGLE_ROW_POINT : CHART_POINT,
      {
        label: this.labelOf(result)(point),
        value: this.valueText(point.value),
        count: point.rowIds.length,
      }
    );
  }

  private renderNumber(result: Ready) {
    const [total] = result.points;
    return html`<div class="dv-chart-number" data-testid="dv-chart-number">
      <span class="dv-chart-number-value">${this.valueText(total?.value ?? null)}</span>
      <span class="dv-chart-note">
        ${this.say(result.rowIds.length === 1 ? CHART_ONE_ROW : CHART_ROWS_COUNT, { count: result.rowIds.length })}
      </span>
    </div>`;
  }

  private renderCanvas(result: Ready) {
    const active = this.logic.activeIndex$.value;
    const point = active === undefined ? undefined : result.points[active];
    const series = this.seriesLabels(result).size;
    const single =
      result.points.length === 1 ? CHART_SINGLE_POINT_SUMMARY : CHART_SUMMARY;
    const summary = this.say(series ? CHART_SPLIT_SUMMARY : single, {
      type: this.say(CHART_TYPE_WORDINGS[result.type]),
      count: result.points.length,
      series,
    });
    return html`<div class="dv-chart-figure"><div
        class="dv-chart-canvas"
        data-testid="dv-chart-canvas"
        data-type="${result.type}"
        role="img"
        tabindex="0"
        aria-label="${summary}"
        @keydown="${this.onCanvasKeydown}"
      ></div>${result.type === 'map' && this.mapCredit$.value ? this.renderZoom() : nothing}</div>
      <div class="dv-chart-live" aria-live="polite" data-testid="dv-chart-live">
        ${point ? this.pointText(result, point) : ''}
      </div>
      ${
        this.renderFailed$.value
          ? html`<p class="dv-chart-note" role="status">
              ${this.say(CHART_STATE_RENDER)}
            </p>`
          : nothing
      }`;
  }

  private renderReady(result: Ready) {
    if (result.type === 'number') return this.renderNumber(result);
    if (result.status === 'empty') {
      return this.renderState(CHART_STATE_EMPTY, 'empty');
    }
    return this.renderCanvas(result);
  }

  private renderState(
    wording: ChromeWording,
    state: string,
    action?: TemplateResult
  ) {
    return html`<div
      class="dv-chart-state"
      role="status"
      data-testid="dv-chart-state"
      data-state="${state}"
    >
      ${state === 'loading' ? LoadingIcon() : nothing}
      <span>${this.say(wording)}</span>
      ${action ?? nothing}
    </div>`;
  }

  private renderFailure(result: Failed) {
    const states: Record<Failed['status'], () => TemplateResult> = {
      loading: () => this.renderState(CHART_STATE_LOADING, 'loading'),
      incomplete: () => this.renderState(CHART_STATE_INCOMPLETE, 'incomplete'),
      unavailable: () =>
        this.renderState(CHART_STATE_UNAVAILABLE, 'unavailable'),
      error: () => {
        const retry = this.view.manager.dataSource.retryValues;
        return this.renderState(
          CHART_STATE_ERROR,
          'error',
          retry
            ? html`<button class="dv-chart-chip" @click="${() => retry.call(this.view.manager.dataSource)}">
                ${this.say(CHART_RETRY)}
              </button>`
            : undefined
        );
      },
      invalid: () => this.renderInvalid(result),
    };
    return states[result.status]();
  }

  private renderInvalid(result: Failed) {
    const reason = 'reason' in result ? result.reason : 'configuration';
    if (reason === 'donut') {
      return this.renderState(
        CHART_STATE_DONUT,
        'invalid',
        this.view.readonly$.value
          ? undefined
          : html`<button
              class="dv-chart-chip"
              data-testid="dv-chart-use-bars"
              @click="${() => this.logic.retype('bar')}"
            >
              ${this.say(CHART_USE_BARS)}
            </button>`
      );
    }
    if (reason === 'too-many-groups') {
      return this.renderState(CHART_STATE_TOO_MANY, 'invalid');
    }
    return this.renderState(CHART_STATE_CONFIGURATION, 'invalid');
  }

  private renderRowButton(rowId: string, reason?: string, readingId?: string) {
    return html`<li>
      <button
        class="dv-chart-row"
        data-testid="dv-chart-row"
        data-row-id="${rowId}"
        @click="${() => this.logic.openRowAt(rowId, readingId)}"
      >
        <span>${this.logic.rowTitle(rowId) ?? this.say(CHART_UNTITLED)}</span>
        ${reason ? html`<span class="dv-chart-row-reason">${reason}</span>` : nothing}
      </button>
    </li>`;
  }

  private renderContributors(result: Ready) {
    const key = this.logic.openKey$.value;
    const point = key ? result.points.find(p => p.key === key) : undefined;
    if (!point) return nothing;
    const shown = this.logic.rowsShown$.value;
    const title = this.say(CHART_ROWS_OF, {
      count: point.rowIds.length,
      label: this.labelOf(result)(point),
    });
    return html`<section
      class="dv-chart-panel"
      role="region"
      aria-label="${title}"
      data-testid="dv-chart-contributors"
    >
      <div class="dv-chart-panel-header">
        <span>${title}</span>
        <button
          class="dv-chart-link"
          @click="${() => {
            this.logic.openKey$.value = undefined;
          }}"
        >
          ${this.say(CHART_CLOSE_ROWS)}
        </button>
      </div>
      <ul class="dv-chart-rows">
        ${repeat(
          point.rowIds.slice(0, shown),
          rowId => rowId,
          rowId => this.renderRowButton(rowId, undefined, point.readingId)
        )}
      </ul>
      ${
        point.rowIds.length > shown
          ? html`<button
              class="dv-chart-link"
              @click="${() => {
                this.logic.rowsShown$.value = shown + ROWS_PAGE;
              }}"
            >
              ${this.say(CHART_SHOW_MORE)}
            </button>`
          : nothing
      }
    </section>`;
  }

  private renderExclusions(result: Ready) {
    if (!result.excluded.length) return nothing;
    return html`<details class="dv-chart-panel" data-testid="dv-chart-excluded">
      <summary>
        ${this.say(CHART_EXCLUDED, { count: result.excluded.length })}
      </summary>
      <ul class="dv-chart-rows">
        ${repeat(
          result.excluded,
          exclusion => exclusion.rowId,
          exclusion =>
            this.renderRowButton(
              exclusion.rowId,
              this.say(EXCLUSION_WORDINGS[exclusion.reason])
            )
        )}
      </ul>
    </details>`;
  }

  private renderTable(result: Ready) {
    if (!this.logic.showData$.value) return nothing;
    const labelOf = this.labelOf(result);
    const isMap = result.type === 'map';
    const missing = result.points.some(point => point.missing > 0);
    const threshold = result.threshold;
    // A line per row: the row's line heads each table row, its reading follows.
    const split = this.seriesLabels(result).size > 0;
    const seriesOf = this.seriesLabelOf(result);
    const columns =
      (missing ? COLUMNS_WITH_MISSING : COLUMNS) + (split ? 1 : 0);
    const head = (point: ChartPoint) =>
      split && point.seriesId !== undefined
        ? html`<th scope="row">${seriesOf(point.seriesId)}</th>
            <td>${labelOf(point)}</td>`
        : html`<th scope="row">${labelOf(point)}</th>`;
    const open = (point: ChartPoint) =>
      split || point.rowIds.length === 1
        ? this.say(CHART_OPEN_ROW)
        : this.say(CHART_OPEN_ROWS, { count: point.rowIds.length });
    return html`<table class="dv-chart-table" data-testid="dv-chart-table">
      <caption>
        ${this.say(CHART_TYPE_WORDINGS[result.type])} ·
        ${this.say(result.rowIds.length === 1 ? CHART_ONE_ROW : CHART_ROWS_COUNT, { count: result.rowIds.length })}
      </caption>
      <thead>
        <tr>
          ${split ? html`<th scope="col">${this.say(CHART_TABLE_SERIES)}</th>` : nothing}
          <th scope="col">${this.say(CHART_TABLE_CATEGORY)}</th>
          ${
            isMap
              ? html`<th scope="col">${this.say(CHART_LATITUDE)}</th>
                  <th scope="col">${this.say(CHART_LONGITUDE)}</th>`
              : html`<th scope="col">${this.say(CHART_TABLE_VALUE)}</th>`
          }
          ${missing ? html`<th scope="col">${this.say(CHART_TABLE_MISSING)}</th>` : nothing}
          <th scope="col">${this.say(CHART_TABLE_ROWS)}</th>
        </tr>
      </thead>
      <tbody>
        ${repeat(
          result.points,
          point => point.key,
          point => html`<tr data-key="${point.key}">
            ${head(point)}
            ${
              isMap && point.coordinates
                ? html`<td class="dv-chart-num">${this.formatCoordinate(point.coordinates[1])}</td>
                    <td class="dv-chart-num">${this.formatCoordinate(point.coordinates[0])}</td>`
                : html`<td class="dv-chart-num">${this.valueText(point.value)}</td>`
            }
            ${missing ? html`<td class="dv-chart-num">${point.missing}</td>` : nothing}
            <td>
              <button
                class="dv-chart-link"
                data-testid="dv-chart-open-point"
                ?disabled="${!point.rowIds.length}"
                @click="${() => this.logic.openPoint(point.key)}"
              >
                ${open(point)}
              </button>
            </td>
          </tr>`
        )}
      </tbody>
      ${
        threshold
          ? html`<tfoot>
              <tr>
                <th scope="row" colspan="${columns}">
                  ${this.say(
                    threshold.label
                      ? CHART_THRESHOLD_ROW
                      : CHART_UNNAMED_THRESHOLD,
                    {
                      label: threshold.label,
                      value: this.format(threshold.value),
                    }
                  )}
                </th>
              </tr>
            </tfoot>`
          : nothing
      }
    </table>`;
  }

  /**
   * Zoom and recentre by button (P4 recette): the pointer pans natively, the
   * wheel keeps scrolling the page, so a map never traps the reader's scroll.
   */
  private renderZoom() {
    const go = (action: 'in' | 'out' | 'reset') => () => {
      if (this.instance) navigateMap(this.instance, action);
    };
    const button = (
      action: 'in' | 'out' | 'reset',
      wording: ChromeWording,
      icon: () => TemplateResult
    ) => {
      const label = this.say(wording);
      return html`<button
        class="dv-chart-icon"
        data-testid="dv-chart-zoom-${action}"
        aria-label="${label}"
        title="${label}"
        @click="${go(action)}"
      >
        ${icon()}
      </button>`;
    };
    return html`<div
      class="dv-chart-zoom"
      role="group"
      aria-label="${this.say(CHART_MAP_NAVIGATION)}"
    >
      ${button('in', CHART_MAP_ZOOM_IN, PlusIcon)}
      ${button('out', CHART_MAP_ZOOM_OUT, MinusIcon)}
      ${button('reset', CHART_MAP_RECENTER, LocateIcon)}
    </div>`;
  }

  private renderHelp() {
    if (!this.logic.showHelp$.value) return nothing;
    const map = this.view.settings$.value?.type === 'map';
    return html`<p class="dv-chart-note" id="dv-chart-help" data-testid="dv-chart-help">
      ${InfoIcon()} ${this.say(CHART_HELP_BODY)}
      ${map ? this.say(CHART_MAP_HINT) : nothing}
      ${map && this.mapCredit$.value ? this.say(CHART_MAP_CREDIT, { credit: this.mapCredit$.value }) : nothing}
    </p>`;
  }

  /**
   * Reading aids, not settings: the configuration is the toolbar's and the
   * view settings' (`chart-config.ts`), these stay with the chart for every
   * reader, read-only included, the table being the chart's text equivalent.
   */
  private renderReading(canShowData: boolean) {
    const showData = this.logic.showData$.value;
    return html`<div class="dv-chart-reading">
      <button
        class="dv-chart-link"
        data-testid="dv-chart-help-toggle"
        aria-expanded="${this.logic.showHelp$.value}"
        aria-controls="dv-chart-help"
        @click="${this.logic.toggleHelp}"
      >
        ${InfoIcon()}${this.say(CHART_HELP)}
      </button>
      ${
        canShowData
          ? html`<button
              class="dv-chart-link"
              data-testid="dv-chart-data-toggle"
              aria-expanded="${showData}"
              @click="${this.logic.toggleData}"
            >
              ${this.say(showData ? CHART_HIDE_DATA : CHART_SHOW_DATA)}
            </button>`
          : nothing
      }
    </div>`;
  }

  override render() {
    const result = this.view.result$.value;
    const ready =
      result.status === 'ready' || result.status === 'empty'
        ? result
        : undefined;
    const notice = this.logic.notice$.value;
    return html`${this.renderHeaderWidget()}
      <section class="dv-chart">
        ${notice ? html`<p class="dv-chart-note" role="status">${this.say(notice)}</p>` : nothing}
        ${ready ? this.renderReady(ready) : this.renderFailure(result as Failed)}
        ${this.renderReading(!!ready && ready.type !== 'number')}
        ${this.renderHelp()}
        ${ready ? this.renderContributors(ready) : nothing}
        ${ready ? this.renderTable(ready) : nothing}
        ${ready && this.logic.showData$.value ? this.renderExclusions(ready) : nothing}
      </section>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'dv-chart-view-ui': ChartViewUI;
  }
}
