import { DATA_VIEW_STATS_MEDIAN } from '../../translations.js';
import type {
  MenuConfig,
  PopupTarget,
} from '@labre/affine-components/context-menu';
import type {
  ChromeWording,
  TranslationParams,
} from '@labre/affine-shared/services';
import {
  formatLocale,
  getThemeObserver,
  ThemeProvider,
} from '@labre/affine-shared/services';
import {
  CenterPeekIcon,
  InformationIcon,
  LocateIcon,
  MapPanelIcon,
  MinusIcon,
  NumberIcon,
  PlusIcon,
  SingleSelectIcon,
  TextIcon,
  TitleIcon,
} from '@blocksuite/icons/lit';
import { batch, computed, signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, nothing, type TemplateResult, unsafeCSS } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import {
  loadMapGeography,
  requiresMapGeography,
} from '../../core/chart/geography/load.js';
import { resolveChartPoint } from '../../core/chart/index.js';
import type {
  MapGeography,
  ChartExclusion,
  ChartPoint,
  ChartResult,
} from '../../core/chart/types.js';
import { t } from '../../core/logical/type-presets.js';
import type { ViewMeasure } from '../../core/statistics/view-calculation.js';
import { type Wording, wordingOf } from '../../core/utils/wording.js';
import { createUniComponentFromWebComponent } from '../../core/utils/uni-component/uni-component.js';
import {
  flatOpenButtonStyles,
  FlatViewUI,
  FlatViewUILogic,
} from '../flat/flat-view-ui.js';
import { chartPalette, thresholdColor } from './chart-palette.js';
import { attachChordArrowFocus } from './echarts-extended.js';
import { chartSettingsEntry } from './chart-config.js';
import {
  CHART_BOX_POINT,
  CHART_EXCLUDED_INVALID_VALUE,
  CHART_FLOW_LABEL,
  CHART_HELP_BOXPLOT,
  CHART_HELP_CHORD,
  CHART_HELP_FLOW_COUNT,
  CHART_HELP_FLOW_SUM,
  CHART_HELP_GRAPH,
  CHART_HELP_PIE,
  CHART_HELP_SANKEY,
  CHART_HELP_SANKEY_STAGES,
  CHART_HELP_STAGES_SUM,
  CHART_HELP_TREEMAP,
  CHART_HELP_XY,
  CHART_LINK_LABEL,
  CHART_NESTED_LABEL,
  CHART_OUTLIER,
  CHART_STATE_POSITIVE_TOTAL,
  CHART_TABLE_FIRST_QUARTILE,
  CHART_TABLE_LOWER_WHISKER,
  CHART_TABLE_OUTLIERS,
  CHART_TABLE_PARENT,
  CHART_TABLE_ROW,
  CHART_TABLE_THIRD_QUARTILE,
  CHART_TABLE_UPPER_WHISKER,
  CHART_XY_POINT,
} from './chart-details.js';
import {
  chartLoadingOverlay,
  chartLoadingState,
  chartLoadingStyles,
} from './chart-loading.js';
import type { ChartSettings, ChartSingleView } from './define.js';
import { type ChartInstance, loadChartEngine } from './echarts-loader.js';
import {
  CHART_FONT_SIZE,
  type ChartColors,
  chartOption,
  chartClickTarget,
  chartPointTarget,
  navigateMap,
} from './echarts-option.js';
import { MAP_DATA_WORDINGS as MAP_TEXT } from './map-data-wordings.js';
import { mapCategoryLabels, MAX_PIES } from './echarts-map.js';
import { MapSession } from './map-session.js';
import { attachMapZoom } from './map-navigation.js';
import {
  type NumberDisplay,
  numberDisplayStyles,
  numberDisplayView,
  type NumberPart,
  withNumberDisplay,
} from './number-display.js';
import { CHART_NUMBER_ROWS } from './number-display-translations.js';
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
  CHART_FLOW_FROM,
  CHART_FLOW_TO,
  CHART_X,
  CHART_Y,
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

/** Same host gesture as opening a relation chip, including cross-source links. */
type RelationOpener = {
  relationHost?: { openRow?(docId: string): void };
};

/** Rows listed at once under a point; "Show more" adds as many. */
const ROWS_PAGE = 50;
const FRACTION_DIGITS = 2;
/** A stored coordinate read back whole: 10 decimals is ~0.01 mm (P4 recette). */
const COORDINATE_DIGITS = 10;

/** One column of the chart's text equivalent; `numeric` aligns it on the end. */
type TableColumn = {
  header: string;
  icon?: () => TemplateResult;
  cell: (point: ChartPoint) => string;
  numeric?: boolean;
};
type TableColumns = { heads: TableColumn[]; values: TableColumn[] };

function unawaitedDraw(ui: { drawOrReport(): Promise<void> }) {
  // Settled inside: drawOrReport never rejects.
  void ui.drawOrReport();
}

function barLabelMeasure(host: HTMLElement, family: string) {
  const ctx = host.ownerDocument.createElement('canvas').getContext('2d');
  if (!ctx) return;
  ctx.font = `${CHART_FONT_SIZE}px ${family}`;
  return (text: string) => {
    const m = ctx.measureText(text);
    return {
      width: m.width,
      height:
        m.fontBoundingBoxAscent + m.fontBoundingBoxDescent || CHART_FONT_SIZE,
    };
  };
}

/** What the renderer is asked to draw at most, past which D3 asks for a broader grouping. */

const EXCLUSION_WORDINGS: Record<ChartExclusion['reason'], ChromeWording> = {
  'unmapped-zone': MAP_TEXT.unmapped,
  'outside-zone': MAP_TEXT.outside,
  'missing-value': CHART_NO_VALUE,
  'invalid-value': CHART_EXCLUDED_INVALID_VALUE,
  'missing-date': CHART_EXCLUDED_MISSING_DATE,
  'invalid-date': CHART_EXCLUDED_INVALID_DATE,
  'missing-latitude': CHART_EXCLUDED_MISSING_LATITUDE,
  'invalid-latitude': CHART_EXCLUDED_INVALID_LATITUDE,
  'missing-longitude': CHART_EXCLUDED_MISSING_LONGITUDE,
  'invalid-longitude': CHART_EXCLUDED_INVALID_LONGITUDE,
};

function kindOf(view: ChartSingleView, id: string): ChartFieldKind | undefined {
  const property = view.propertyGetOrCreate(id);
  if (property.type$.value === 'relation') return 'relation';
  const type = property.dataType$.value;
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

  /** What had the focus when the list opened: Escape gives it back. */
  opener: Element | null = null;
  readonly rowsShown$ = signal(ROWS_PAGE);
  readonly notice$ = signal<ChromeWording | undefined>(undefined);

  /** Every property a chart can read, hidden ones included. */
  readonly fields$ = computed((): (ChartField & { name: string })[] => {
    const readings = this.view.readingsSource.chartReadings?.();
    const tracked = new Set(
      readings?.status === 'ready' ? readings.temporalPropertyIds : undefined
    );
    return this.view.propertiesRaw$.value.flatMap(property => {
      const kind = kindOf(this.view, property.id);
      return kind
        ? [
            {
              id: property.id,
              kind,
              name: property.name$.value,
              temporal: tracked.has(property.id),
            },
          ]
        : [];
    });
  });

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

  /**
   * The number's presentation only: the operation and its result stay the
   * engine's. Read at the moment of writing; an unchanged one writes nothing.
   */
  updateNumberDisplay(
    change: (display: NumberDisplay | undefined) => NumberDisplay | undefined
  ) {
    const settings = this.view.settings$.peek();
    if (!settings) return;
    const next = change(settings.numberDisplay);
    if (JSON.stringify(next) === JSON.stringify(settings.numberDisplay)) return;
    this.apply(withNumberDisplay(settings, next));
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
  openPoint = (key: string, nodeId?: string) => {
    const query = this.view.query$.peek();
    const geography = this.view.geography$.peek();
    const point = query
      ? resolveChartPoint(
          this.view,
          query,
          key,
          this.view.readingsSource.chartReadings?.(),
          geography === 'failed' ? undefined : geography
        )
      : undefined;
    if (!point) return;
    if (nodeId !== undefined) {
      if (
        (query?.type === 'graph' || query?.type === 'chord') &&
        (point.link?.source === nodeId || point.link?.target === nodeId)
      ) {
        // A label follows a link beside the chart. The saved row layout
        // still governs clicks on contributing rows and on edges.
        const { relationHost } = this.view.manager.dataSource as RelationOpener;
        if (relationHost?.openRow) relationHost.openRow(nodeId);
        else this.openRow(nodeId);
      }
      return;
    }
    const [only] = point.rowIds;
    if (point.rowIds.length === 1 && only) {
      this.openRowAt(only, point.readingId);
      return;
    }
    this.rowsShown$.value = ROWS_PAGE;
    this.opener = document.activeElement;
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

const HAIRLINE = unsafeCSS(`1px solid ${cssVarV2.layer.insideBorder.border}`);

/**
 * The data table and the row lists (contributors, excluded rows) in the
 * table view's terms (PO recette Islande 2026-12-17): a 6px cell padding
 * around the cell's 14/22 text, so a row is 34px plus its 1px hairline,
 * the table view's 35px; headers in the secondary colour at weight 500,
 * every cell, row titles included, at 400; horizontal hairlines, a top one
 * over the header. One departure, the read-only table's: no vertical
 * separator (`table/styles.ts`, PO rule of 2026-12-17).
 */
export const chartTableStyles = css`
  .dv-chart-table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--data-view-cell-text-size, 14px);
    line-height: var(--data-view-cell-text-line-height, 22px);
    font-variant-numeric: tabular-nums;
  }

  .dv-chart-table caption {
    padding: 4px 6px;
    text-align: start;
    color: var(--affine-text-secondary-color);
  }

  .dv-chart-table th,
  .dv-chart-table td {
    padding: 6px;
    border: none;
    border-bottom: ${HAIRLINE};
    font-weight: 400;
    text-align: start;
    vertical-align: top;
  }

  .dv-chart-table thead th {
    border-top: ${HAIRLINE};
    font-weight: 500;
    white-space: nowrap;
    vertical-align: middle;
    color: var(--affine-text-secondary-color);
  }

  .dv-chart-heading {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .dv-chart-heading > span {
    display: flex;
    color: var(--affine-icon-color);
    font-size: 16px;
  }

  .dv-chart-num .dv-chart-heading {
    justify-content: flex-end;
  }

  .dv-chart-table tfoot th {
    color: var(--affine-text-secondary-color);
  }

  /* A box plot's seven columns scroll in place on a phone, never the page. */
  .dv-chart-table-scroll {
    overflow-x: auto;
  }

  .dv-chart-table .dv-chart-num {
    text-align: end;
    white-space: nowrap;
  }

  /*
   * A point opens from its row's title, as the table view's peek button
   * (table/pc/row/row.ts): 24px, floating at the cell's end, shown on the
   * row's hover or focus. Its room is kept at rest, so showing it moves no
   * text and a long title wraps before it, never under it.
   */
  .dv-chart-table .dv-chart-opens {
    position: relative;
    padding-inline-end: 36px;
  }

  .dv-chart-open-point {
    position: absolute;
    top: 5px;
    inset-inline-end: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 24px;
    height: 24px;
    padding: 0;
    border: ${HAIRLINE};
    border-radius: 4px;
    background: var(--affine-background-primary-color);
    box-shadow: var(--affine-button-shadow);
    color: var(--affine-icon-color);
    cursor: pointer;
    opacity: 0;
  }

  .dv-chart-open-point svg {
    width: 16px;
    height: 16px;
  }

  .dv-chart-table tr:is(:hover, :focus-within) .dv-chart-open-point {
    opacity: 1;
  }

  .dv-chart-open-point:hover {
    background-image: linear-gradient(
      var(--affine-hover-color),
      var(--affine-hover-color)
    );
  }

  /* No hover on a touch screen: the button shows at rest, its row grows to
     44px and its target fills that height. */
  @media (pointer: coarse) {
    .dv-chart-table tbody :is(th, td) {
      padding-block: 11px;
    }

    .dv-chart-open-point {
      top: 10px;
      opacity: 1;
    }

    .dv-chart-open-point::after {
      content: '';
      position: absolute;
      inset: -11px;
    }
  }

  .dv-chart-rows {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .dv-chart-rows > li + li {
    border-top: ${HAIRLINE};
  }

  .dv-chart-row {
    display: flex;
    gap: 8px;
    width: 100%;
    min-height: 34px;
    align-items: start;
    padding: 6px;
    border: none;
    border-radius: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-size: var(--data-view-cell-text-size, 14px);
    line-height: var(--data-view-cell-text-line-height, 22px);
    text-align: start;
    cursor: pointer;
  }

  .dv-chart-row-reason {
    margin-inline-start: auto;
    color: var(--affine-text-secondary-color);
    text-align: end;
  }
`;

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

      /* A wait holds the footprint of what it waits for (chart-loading.ts). */
      .dv-chart-canvas,
      .dv-chart-loading {
        height: 320px;
      }

      .dv-chart-canvas {
        width: 100%;
        border-radius: 8px;
      }

      /* Preserve room for the coastline or the names around a network.
         The loading state reserves the same space before the first paint. */
      :is(.dv-chart-canvas,.dv-chart-loading):is([data-type='map'],[data-type='graph'],[data-type='chord']) {
        height: clamp(400px, 60vh, 720px);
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
    chartTableStyles,
    thresholdFormStyles,
    chartLoadingStyles,
    numberDisplayStyles,
  ];

  private instance: ChartInstance | undefined;
  private detachMapZoom?: () => void;
  private zoomBottom?: number;
  private session?: MapSession;
  private readonly mapLimited$ = signal(false);
  private readonly mapTooDense$ = signal(false);
  private instanceHost: HTMLElement | undefined;
  private drawn: unknown[] = [];
  /** What the canvas shows: a click's series and index are read against it. */
  private shown: Ready | undefined;
  private shownOption: Record<string, unknown> | undefined;
  private names: { result: Ready; labels: Map<string, string> } | undefined;
  private resizeObserver: ResizeObserver | undefined;
  private readonly renderFailed$ = signal(false);
  /** The canvas on screen holds a drawn chart, not an engine still loading. */
  private readonly painted$ = signal(false);
  private readonly mapCredit$ = signal<string | undefined>(undefined);
  private readonly numberAdding$ = signal<NumberPart | undefined>(undefined);
  private readonly numberInvalid$ = signal<NumberPart | undefined>(undefined);

  override connectedCallback() {
    super.connectedCallback();
    this.dataset.testid = 'dv-chart-view';
    // Canvas colours are resolved at paint time. The editor's canvas can
    // have a different theme from the surrounding document.
    const theme$ =
      this.std?.getOptional(ThemeProvider)?.theme$ ?? getThemeObserver().theme$;
    this.disposables.add(
      theme$.subscribe(() => {
        this.drawn = [];
        this.requestUpdate();
      })
    );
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

  /** A property's name, never its id: an unnamed one reads as `fallback`. */
  private propertyName(id: string | undefined, fallback: ChromeWording) {
    const name = id
      ? this.view.propertiesRaw$.value
          .find(property => property.id === id)
          ?.name$.value.trim()
      : undefined;
    return name || this.say(fallback);
  }

  /** A flow between two properties names both, so twin categories read apart. */
  private flowEnds() {
    const settings = this.view.settings$.value;
    if (settings?.type !== 'sankey' || !('fromId' in settings)) return;
    return {
      from: this.propertyName(settings.fromId, CHART_FLOW_FROM),
      to: this.propertyName(settings.toId, CHART_FLOW_TO),
    };
  }

  private axisNames() {
    const settings = this.view.settings$.value;
    const axes = settings && 'xId' in settings ? settings : undefined;
    return {
      x: this.propertyName(axes?.xId, CHART_X),
      y: this.propertyName(axes?.yId, CHART_Y),
    };
  }

  private zoneName = (point: ChartPoint) => {
    const zone = point.zone;
    return (this.locale.startsWith('fr') && zone?.nameFr) || zone?.name || '';
  };

  private get mapDisplay() {
    const settings = this.view.settings$.value;
    return settings?.type === 'map' ? settings.mapDisplay : undefined;
  }

  private spokenLabel(result: Ready, point: ChartPoint) {
    const label = this.labelOf(result)(point);
    return point.zone && this.mapDisplay?.mode === 'pies'
      ? this.say(MAP_TEXT.breakdown, {
          area: this.zoneName(point),
          category: label,
        })
      : label;
  }

  private labelOf(result: Ready) {
    const formatX = this.formatX(result);
    const flow = this.flowEnds();
    const label = (point: ChartPoint): string => {
      // Start and end always explicit: a label alone may hide the direction.
      if (point.link) {
        const ends = {
          source: point.link.sourceLabel,
          target: point.link.targetLabel,
        };
        return flow
          ? this.say(CHART_FLOW_LABEL, { ...ends, ...flow })
          : this.say(CHART_LINK_LABEL, ends);
      }
      if (point.zone && this.mapDisplay?.mode === 'clusters')
        return this.zoneName(point);
      if (point.label != null) return point.label;
      if (point.category === true) return this.say(CHART_YES);
      if (point.category === false) return this.say(CHART_NO);
      if (point.zone) return this.say(CHART_NO_VALUE);
      if (point.x !== undefined) return formatX(point.x);
      const [only] = point.rowIds;
      if ((point.coordinates || point.xy) && only) {
        return this.logic.rowTitle(only) ?? this.say(CHART_UNTITLED);
      }
      return this.say(CHART_NO_VALUE);
    };
    return result.type === 'map' && this.mapDisplay?.mode === 'pies'
      ? mapCategoryLabels(result.points, label)
      : label;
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
    this.session?.dispose();
    this.session = undefined;
    this.resizeObserver?.disconnect();
    this.resizeObserver = undefined;
    this.detachMapZoom?.();
    this.detachMapZoom = undefined;
    this.instance?.dispose();
    this.instance = undefined;
    this.instanceHost = undefined;
    this.drawn = [];
    this.painted$.value = false;
  }

  override updated() {
    unawaitedDraw(this);
  }

  /** Lit's `updated` is synchronous: the draw reports its own failure. */
  async drawOrReport() {
    try {
      await this.draw();
      // Read after the await: a draw superseded meanwhile leaves the newer one's host.
      this.painted$.value = !!this.instanceHost?.isConnected;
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
    const secondaryText = resolveColor(
      host,
      'var(--affine-text-secondary-color, #8e8d91)'
    );
    const surface = resolveColor(
      host,
      'var(--affine-background-secondary-color, #f4f4f5)'
    );
    // A canvas cannot inherit custom properties inside a colour mix.
    const tint = (share: number) =>
      `color-mix(in srgb, ${secondaryText} ${share}%, ${surface})`;
    const map = settings?.type === 'map';
    return {
      series: chartPalette(
        value => resolveColor(host, value),
        settings?.accent
      ),
      threshold: resolveColor(host, thresholdColor(threshold)),
      text: resolveColor(host, 'var(--affine-text-primary-color, #121212)'),
      secondaryText,
      line: resolveColor(host, 'var(--affine-border-color, #e3e2e4)'),
      border: map ? tint(56) : undefined,
      area: map ? tint(10) : surface,
    };
  }

  private setLevel(level: MapGeography['level']) {
    const current = this.view.geography$.peek();
    this.mapTooDense$.value = false;
    if (current && current !== 'failed' && current.level !== level) {
      // A dense zoom must not destroy the live map or strand a reader on
      // an error screen. Revert the local level before any subscriber paints.
      batch(() => {
        this.view.geography$.value = { ...current, level };
        const proposed = this.view.result$.peek();
        if (
          level !== 'auto' &&
          proposed.status === 'invalid' &&
          proposed.reason === 'too-many-groups'
        ) {
          this.view.geography$.value = current;
          this.mapTooDense$.value = true;
        } else this.logic.activeIndex$.value = undefined;
      });
    }
  }

  private mapChanged(reset = false) {
    if (!this.instance || !this.session) return;
    if (this.session.move(this.instance, reset, level => this.setLevel(level)))
      this.requestUpdate();
  }

  private async draw() {
    const host = this.querySelector<HTMLElement>('.dv-chart-canvas');
    const result = this.view.result$.peek();
    const settings = this.view.settings$.peek();
    if (
      settings?.type === 'map' &&
      requiresMapGeography(settings.mapDisplay) &&
      !this.view.geography$.peek()
    ) {
      this.disposeChart();
      const view = this.view;
      const geography = await loadMapGeography().catch(() => 'failed' as const);
      if (this.isConnected && this.view === view && !view.geography$.peek())
        view.geography$.value = geography;
      return;
    }
    if (!host || (result.status !== 'ready' && result.status !== 'empty')) {
      this.disposeChart();
      return;
    }
    if (this.instanceHost && this.instanceHost !== host) this.disposeChart();
    if (settings?.type === 'map') {
      this.session ??= new MapSession();
      if (this.session.updateScope(settings, result)) {
        this.setLevel('auto');
        if (result !== this.view.result$.peek()) return;
      }
    } else {
      this.session?.dispose();
      this.session = undefined;
    }
    // Same data, viewport, settings and element: nothing to redraw.
    const family = getComputedStyle(host).fontFamily || 'sans-serif';
    const inputs = [result, settings, host, this.session?.revision, family];
    if (inputs.every((input, index) => input === this.drawn[index])) return;
    this.drawn = inputs;
    const engine = await loadChartEngine();
    if (!host.isConnected || this.drawn !== inputs) return;
    const scene =
      settings?.type === 'map'
        ? await this.session?.prepare(engine, host, result, settings)
        : undefined;
    if (!host.isConnected || this.drawn !== inputs) return;
    this.mapCredit$.value = scene?.map?.credit;
    this.mapLimited$.value = !!scene?.limited;
    const fonts = host.ownerDocument.fonts;
    const font = `${CHART_FONT_SIZE}px ${family}`;
    const pending = fonts?.check?.(font) === false;
    if (pending) {
      // ZRender caches widths by font. Keep fallback measurements under
      // their own family and repaint only the still-current scene.
      void fonts.load(font).then(
        () => {
          if (host.isConnected && this.drawn === inputs && fonts.check(font)) {
            this.drawn = [];
            this.requestUpdate();
          }
        },
        () => {
          /* Keep the fallback when the font cannot be loaded. */
        }
      );
    }
    const fontFamily = pending ? 'sans-serif' : family;
    const option = chartOption({
      fontFamily,
      measureLabel:
        result.type === 'bar' && settings?.labels
          ? barLabelMeasure(host, fontFamily)
          : undefined,
      worldMap: scene?.map?.name,
      mapDisplay: scene?.mapDisplay,
      mapViewport: scene?.mapViewport,
      mapArea: scene?.mapArea,
      mapRadius: scene?.mapRadius,
      mapMeridian: scene?.mapMeridian,
      zoneLabelOf: this.zoneName,
      result,
      orientation:
        settings && 'orientation' in settings
          ? settings.orientation
          : undefined,
      labels: settings?.labels,
      arrows: settings?.arrows,
      legend: settings?.legend,
      colors: this.colors(host, settings),
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      labelOf: this.labelOf(result),
      seriesLabelOf: this.seriesLabelOf(result),
      format: this.format,
      formatX: this.formatX(result),
    });
    if (!option) return;
    if (this.instanceHost !== host) {
      const instance = engine.init(host);
      attachChordArrowFocus(instance, () => this.shownOption);
      instance.on('click', event => {
        const shown = this.shown;
        if (!shown) return;
        const target = chartClickTarget(shown.points, event, shown.type);
        if (target) {
          // A side panel resizes the plot. Clear the last pointer before
          // ECharts queues a tooltip replay on the previous canvas.
          instance.dispatchAction({ type: 'hideTip' });
          this.logic.openPoint(target.key, target.nodeId);
        }
      });
      this.resizeObserver = new ResizeObserver(() => {
        if (this.instance !== instance) return;
        const refit = this.session?.resize(host);
        if (refit) instance.dispatchAction({ type: 'hideTip' });
        instance.resize();
        if (refit) this.requestUpdate();
      });
      this.resizeObserver.observe(host);
      this.instance = instance;
      this.instanceHost = host;
    }
    if (result !== this.shown && result.type === 'map')
      this.logic.activeIndex$.value = undefined;
    this.shown = result;
    this.shownOption = option;
    this.instance?.setOption(option, true);
    if (scene?.map && this.instance) {
      if (!this.detachMapZoom || this.zoomBottom !== this.session?.bottom) {
        this.detachMapZoom?.();
        this.zoomBottom = this.session?.bottom;
        this.detachMapZoom = attachMapZoom(
          host,
          this.instance,
          () => this.mapChanged(),
          this.zoomBottom
        );
      }
    } else {
      this.detachMapZoom?.();
      this.detachMapZoom = undefined;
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
      const settings = this.view.settings$.peek();
      const display =
        settings?.type === 'map' ? settings.mapDisplay : undefined;
      if (next === undefined) return;
      // The same (series, index) a click reports: a line per row is a series each.
      if (current !== undefined) {
        const previous = chartPointTarget(
          result.points,
          current,
          result.type,
          display,
          this.session?.drawnArea
        );
        if (previous)
          this.instance?.dispatchAction({ type: 'downplay', ...previous });
      }
      const target = chartPointTarget(
        result.points,
        next,
        result.type,
        display,
        this.session?.drawnArea
      );
      if (target)
        this.instance?.dispatchAction({ type: 'highlight', ...target });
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
      event.stopPropagation();
      this.logic.openKey$.value = undefined;
    }
  };

  /** The keyboard is in the list: Escape closes it, and does nothing else. */
  private readonly onContributorsKeydown = (event: KeyboardEvent) => {
    if (
      event.key !== 'Escape' ||
      event.isComposing ||
      event.defaultPrevented ||
      // An open menu closes first, from its own listener on the document.
      document.querySelector('affine-menu, mobile-menu')
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    this.logic.openKey$.value = undefined;
    const { opener } = this.logic;
    const back =
      opener instanceof HTMLElement && this.contains(opener)
        ? opener
        : this.querySelector<HTMLElement>('.dv-chart-canvas');
    back?.focus();
  };

  private pointText(result: Ready, point: ChartPoint) {
    const label = this.spokenLabel(result, point);
    if (point.xy) {
      const axes = this.axisNames();
      return this.say(CHART_XY_POINT, {
        label,
        xName: axes.x,
        x: this.format(point.xy[0]),
        yName: axes.y,
        y: this.format(point.xy[1]),
      });
    }
    if (point.box) {
      const [low, q1, median, q3, high] = point.box;
      return this.say(CHART_BOX_POINT, {
        label,
        low: this.format(low),
        q1: this.format(q1),
        median: this.format(median),
        q3: this.format(q3),
        high: this.format(high),
        outliers: point.outliers?.length ?? 0,
      });
    }
    if (point.seriesId !== undefined) {
      return this.say(CHART_SERIES_POINT, {
        series: this.seriesLabelOf(result)(point.seriesId),
        label,
        value: this.valueText(point.value),
      });
    }
    return this.say(
      point.rowIds.length === 1 ? CHART_SINGLE_ROW_POINT : CHART_POINT,
      {
        label: point.parentLabel
          ? this.say(CHART_NESTED_LABEL, { parent: point.parentLabel, label })
          : label,
        value: this.valueText(point.value),
        count: point.rowIds.length,
      }
    );
  }

  /** Settled inside, never rejects. */
  private async focusLater(selector: string) {
    try {
      await this.updateComplete;
      this.querySelector<HTMLElement>(selector)?.focus();
    } catch {
      // Detached meanwhile: nothing to focus.
    }
  }

  private renderNumber(result: Ready) {
    const [total] = result.points;
    return numberDisplayView({
      value: this.valueText(total?.value ?? null),
      rows: result.rowIds.length,
      display: this.view.settings$.value?.numberDisplay,
      editable: !this.view.readonly$.value,
      say: (wording, params) => this.say(wording, params),
      locale: this.locale,
      adding: this.numberAdding$.value,
      setAdding: part => {
        this.numberAdding$.value = part;
      },
      invalid: this.numberInvalid$.value,
      setInvalid: part => {
        this.numberInvalid$.value = part;
      },
      update: change => this.logic.updateNumberDisplay(change),
      focus: selector => void this.focusLater(selector),
    });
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
    const waiting = !this.painted$.value && !this.renderFailed$.value;
    return html`<div class="dv-chart-figure"><div
        class="dv-chart-canvas"
        data-testid="dv-chart-canvas"
        data-type="${result.type}"
        role="img"
        tabindex="0"
        aria-label="${summary}"
        aria-busy="${waiting}"
        @keydown="${this.onCanvasKeydown}"
      ></div>${waiting ? chartLoadingOverlay() : nothing}${result.type === 'map' && this.mapCredit$.value ? this.renderZoom() : nothing}</div>
      <div class="dv-chart-live" aria-live="polite" data-testid="dv-chart-live">
        ${point ? this.pointText(result, point) : ''}
      </div>
      ${
        result.type === 'map' && this.mapTooDense$.value
          ? html`<p class="dv-chart-note" role="status">${this.say(MAP_TEXT.dense)}</p>`
          : nothing
      }
      ${
        result.type === 'map' && this.mapLimited$.value
          ? html`<p class="dv-chart-note" role="status">${this.say(MAP_TEXT.limit, { count: MAX_PIES })}</p>`
          : nothing
      }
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
    if (
      result.type === 'map' &&
      this.mapDisplay?.weightId &&
      this.mapDisplay.mode !== 'points' &&
      result.points.every(p => p.value === 0)
    )
      return this.renderState(MAP_TEXT.zero, 'zero');
    return this.renderCanvas(result);
  }

  private renderState(
    wording: ChromeWording,
    state: string,
    action?: TemplateResult
  ) {
    if (state === 'loading') {
      const settings = this.view.settings$.value;
      const display = settings?.numberDisplay;
      return chartLoadingState(this.say(wording), settings?.type, {
        described: !!display?.description && !display.hideDescription,
        editable: !this.view.readonly$.value,
      });
    }
    return html`<div
      class="dv-chart-state"
      role="status"
      data-testid="dv-chart-state"
      data-state="${state}"
    >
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
        const data = this.view.manager.dataSource;
        const retry =
          this.view.geography$.peek() === 'failed' &&
          requiresMapGeography(this.mapDisplay)
            ? () => {
                this.view.geography$.value = undefined;
              }
            : data.retryValues?.bind(data);
        return this.renderState(
          CHART_STATE_ERROR,
          'error',
          retry
            ? html`<button class="dv-chart-chip" @click="${() => retry()}">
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
    // Shares of a total that is not positive: bars read the same values.
    const useBars = this.view.readonly$.value
      ? undefined
      : html`<button
          class="dv-chart-chip"
          data-testid="dv-chart-use-bars"
          @click="${() => this.logic.retype('bar')}"
        >
          ${this.say(CHART_USE_BARS)}
        </button>`;
    if (reason === 'donut') {
      return this.renderState(CHART_STATE_DONUT, 'invalid', useBars);
    }
    if (reason === 'positive-total') {
      return this.renderState(CHART_STATE_POSITIVE_TOTAL, 'invalid', useBars);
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
      label: this.spokenLabel(result, point),
    });
    // Labre reads this test id: its full page leaves Escape to an open list.
    return html`<section
      class="dv-chart-panel"
      role="region"
      aria-label="${title}"
      data-testid="dv-chart-contributors"
      @keydown="${this.onContributorsKeydown}"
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

  /**
   * The table's columns for a chart type: `heads` name a point (the first is
   * the row header), `values` read it. Every head is a title or a label.
   */
  private tableColumns(result: Ready): TableColumns {
    const labelOf = this.labelOf(result);
    const number = (
      header: ChromeWording | string,
      read: (point: ChartPoint) => number | null | undefined,
      format: (value: number) => string = this.format
    ): TableColumn => ({
      header: typeof header === 'string' ? header : this.say(header),
      numeric: true,
      cell: point => {
        const value = read(point);
        return value == null ? '—' : format(value);
      },
    });
    const category: TableColumn = {
      header: this.say(CHART_TABLE_CATEGORY),
      icon: result.type === 'line' ? TextIcon : SingleSelectIcon,
      cell: labelOf,
    };
    const value = number(CHART_TABLE_VALUE, point => point.value);
    const xy = (): TableColumns => {
      const axes = this.axisNames();
      return {
        heads: [
          { header: this.say(CHART_TABLE_ROW), icon: TitleIcon, cell: labelOf },
        ],
        values: [
          number(axes.x, p => p.xy?.[0]),
          number(axes.y, p => p.xy?.[1]),
        ],
      };
    };
    const links = (): TableColumns => {
      // Between two properties, each end is headed by its property's name.
      const flow = this.flowEnds();
      return {
        heads: [
          {
            header: flow?.from ?? this.say(CHART_FLOW_FROM),
            cell: point => point.link?.sourceLabel ?? labelOf(point),
          },
          {
            header: flow?.to ?? this.say(CHART_FLOW_TO),
            cell: point => point.link?.targetLabel ?? '—',
          },
        ],
        values: [value],
      };
    };
    const byType: Partial<Record<Ready['type'], () => TableColumns>> = {
      map: () =>
        this.mapDisplay && this.mapDisplay.mode !== 'points'
          ? {
              heads: [
                {
                  header: this.say(MAP_TEXT.area),
                  icon: MapPanelIcon,
                  cell: this.zoneName,
                },
                ...(this.mapDisplay.mode === 'pies' ? [category] : []),
              ],
              values: [value],
            }
          : {
              heads: [
                {
                  header: this.say(CHART_TABLE_ROW),
                  icon: TitleIcon,
                  cell: labelOf,
                },
              ],
              values: [
                number(
                  CHART_LATITUDE,
                  p => p.coordinates?.[1],
                  this.formatCoordinate
                ),
                number(
                  CHART_LONGITUDE,
                  p => p.coordinates?.[0],
                  this.formatCoordinate
                ),
              ],
            },
      treemap: () => {
        const nested = result.points.some(point => point.parentLabel);
        const parent: TableColumn = {
          header: this.say(CHART_TABLE_PARENT),
          cell: point => point.parentLabel ?? '—',
        };
        return {
          heads: nested ? [parent, category] : [category],
          values: [value],
        };
      },
      scatter: xy,
      quadrant: xy,
      boxplot: () => {
        const list = new Intl.ListFormat(this.locale, { type: 'unit' });
        const outliers: TableColumn = {
          header: this.say(CHART_TABLE_OUTLIERS),
          cell: point =>
            point.outliers?.length
              ? list.format(
                  point.outliers.map(outlier =>
                    this.say(CHART_OUTLIER, {
                      title:
                        this.logic.rowTitle(outlier.rowId) ??
                        this.say(CHART_UNTITLED),
                      value: this.format(outlier.value),
                    })
                  )
                )
              : '—',
        };
        return {
          heads: [category],
          values: [
            number(CHART_TABLE_LOWER_WHISKER, p => p.box?.[0]),
            number(CHART_TABLE_FIRST_QUARTILE, p => p.box?.[1]),
            number(DATA_VIEW_STATS_MEDIAN, p => p.box?.[2]),
            number(CHART_TABLE_THIRD_QUARTILE, p => p.box?.[3]),
            number(CHART_TABLE_UPPER_WHISKER, p => p.box?.[4]),
            outliers,
          ],
        };
      },
      graph: links,
      chord: links,
      sankey: links,
    };
    const build = byType[result.type];
    if (build) return build();
    // A line per row: the row's line heads each table row, its reading follows.
    const seriesOf = this.seriesLabelOf(result);
    const series: TableColumn = {
      header: this.say(CHART_TABLE_SERIES),
      icon: TitleIcon,
      cell: point =>
        point.seriesId === undefined ? '—' : seriesOf(point.seriesId),
    };
    const split = this.seriesLabels(result).size > 0;
    return { heads: split ? [series, category] : [category], values: [value] };
  }

  private renderTable(result: Ready) {
    if (!this.logic.showData$.value) return nothing;
    const missing = result.points.some(point => point.missing > 0);
    const threshold = result.threshold;
    const split = this.seriesLabels(result).size > 0;
    const { heads, values } = this.tableColumns(result);
    const columns = heads.length + values.length + (missing ? 1 : 0);
    const open = (point: ChartPoint) =>
      split || point.rowIds.length === 1
        ? this.say(CHART_OPEN_ROW)
        : this.say(CHART_OPEN_ROWS, { count: point.rowIds.length });
    const heading = (label: string, icon: () => TemplateResult) =>
      html`<div class="dv-chart-heading"><span aria-hidden="true">${icon()}</span>${label}</div>`;
    const headerClass = (column: TableColumn) =>
      column.numeric ? 'dv-chart-num' : nothing;
    // A gap (no row behind the point) has nothing to open: no button.
    const titleCell = (point: ChartPoint, column: TableColumn) => {
      if (!point.rowIds.length)
        return html`<th scope="row">${column.cell(point)}</th>`;
      const label = open(point);
      return html`<th scope="row" class="dv-chart-opens">
        ${column.cell(point)}<button
          class="dv-chart-open-point"
          data-testid="dv-chart-open-point"
          aria-label="${label}"
          title="${label}"
          @click="${() => this.logic.openPoint(point.key)}"
        >
          ${CenterPeekIcon()}
        </button>
      </th>`;
    };
    return html`<div class="dv-chart-table-scroll"><table class="dv-chart-table" data-testid="dv-chart-table">
      <caption>
        ${this.say(CHART_TYPE_WORDINGS[result.type])} ·
        ${this.say(result.rowIds.length === 1 ? CHART_ONE_ROW : CHART_ROWS_COUNT, { count: result.rowIds.length })}
      </caption>
      <thead>
        <tr>
          ${[...heads, ...values].map(
            column =>
              html`<th scope="col" class="${headerClass(column)}">${heading(column.header, column.icon ?? (column.numeric ? NumberIcon : TextIcon))}</th>`
          )}
          ${missing ? html`<th scope="col" class="dv-chart-num">${heading(this.say(CHART_TABLE_MISSING), NumberIcon)}</th>` : nothing}
        </tr>
      </thead>
      <tbody>
        ${repeat(
          result.points,
          point => point.key,
          point => html`<tr data-key="${point.key}">
            ${heads.map((column, index) =>
              index === 0
                ? titleCell(point, column)
                : html`<td>${column.cell(point)}</td>`
            )}
            ${values.map(
              column =>
                html`<td class="${headerClass(column)}">${column.cell(point)}</td>`
            )}
            ${missing ? html`<td class="dv-chart-num">${point.missing}</td>` : nothing}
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
    </table></div>`;
  }

  /**
   * Zoom and recentre by button (P4 recette): the pointer pans natively, the
   * wheel keeps scrolling the page, so a map never traps the reader's scroll.
   */
  private renderZoom() {
    const go = (action: 'in' | 'out' | 'reset') => () => {
      if (this.instance) {
        navigateMap(this.instance, action, this.session?.home);
        this.mapChanged(action === 'reset');
      }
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

  /** How a chart past bars and lines reads, in its own properties' names. */
  private typeHelp(settings: ChartSettings | undefined): string {
    if (!settings) return '';
    const name = (id: string) => this.propertyName(id, CHART_UNTITLED);
    const flowWidth = (measure: ViewMeasure, sum: ChromeWording) =>
      measure.operation === 'sum'
        ? this.say(sum, { property: name(measure.propertyId) })
        : this.say(CHART_HELP_FLOW_COUNT);
    const xy = (axes: { xId: string; yId: string }) =>
      this.say(CHART_HELP_XY, { x: name(axes.xId), y: name(axes.yId) });
    const byType: Partial<Record<ChartSettings['type'], () => string[]>> = {
      pie: () => [this.say(CHART_HELP_PIE)],
      treemap: () => [this.say(CHART_HELP_TREEMAP)],
      scatter: () => ('xId' in settings ? [xy(settings)] : []),
      quadrant: () => ('xId' in settings ? [xy(settings)] : []),
      boxplot: () =>
        settings.type === 'boxplot'
          ? [
              this.say(CHART_HELP_BOXPLOT, {
                property: name(settings.propertyId),
              }),
            ]
          : [],
      graph: () =>
        'relationId' in settings
          ? [
              this.say(CHART_HELP_GRAPH, {
                relation: name(settings.relationId),
              }),
            ]
          : [],
      chord: () =>
        'relationId' in settings
          ? [
              this.say(CHART_HELP_CHORD, {
                relation: name(settings.relationId),
              }),
            ]
          : [],
      sankey: () => {
        if (settings.type !== 'sankey') return [];
        if ('stageId' in settings) {
          return [
            this.say(CHART_HELP_SANKEY_STAGES, {
              stage: name(settings.stageId),
            }),
            flowWidth(settings.measure, CHART_HELP_STAGES_SUM),
          ];
        }
        return [
          this.say(CHART_HELP_SANKEY, {
            from: name(settings.fromId),
            to: name(settings.toId),
          }),
          flowWidth(settings.measure, CHART_HELP_FLOW_SUM),
        ];
      },
    };
    return (byType[settings.type]?.() ?? []).join(' ');
  }

  private renderHelp() {
    if (!this.logic.showHelp$.value) return nothing;
    const settings = this.view.settings$.value;
    const map = settings?.type === 'map';
    const result = this.view.result$.value;
    const rows =
      (result.status === 'ready' || result.status === 'empty') &&
      result.type === 'number'
        ? this.say(CHART_NUMBER_ROWS, { count: result.rowIds.length })
        : nothing;
    return html`<p class="dv-chart-note" id="dv-chart-help" data-testid="dv-chart-help">
      ${InformationIcon()} ${this.say(CHART_HELP_BODY)} ${this.typeHelp(settings)} ${rows}
      ${map ? this.say(CHART_MAP_HINT) : nothing}
      ${map ? this.say(MAP_TEXT.borders) : nothing}
      ${
        this.mapDisplay && this.mapDisplay.mode !== 'points'
          ? this.mapDisplay.weightId
            ? this.say(MAP_TEXT.weight, {
                property: this.propertyName(
                  this.mapDisplay.weightId,
                  CHART_TABLE_VALUE
                ),
              })
            : this.say(MAP_TEXT.count)
          : nothing
      }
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
        ${InformationIcon()}${this.say(CHART_HELP)}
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
