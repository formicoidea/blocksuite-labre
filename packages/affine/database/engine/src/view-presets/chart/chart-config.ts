import {
  menu,
  type MenuConfig,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import { ICON_COLORS } from '@labre/affine-components/icon-picker';
import { COLOR_NAME_WORDINGS } from '@labre/affine-components/translations';
import {
  type ChromeWording,
  formatLocale,
} from '@labre/affine-shared/services';
import { ArrowRightSmallIcon, ChartPanelIcon } from '@blocksuite/icons/lit';
import { html } from 'lit';
import { styleMap } from '@labre/global/lit';

import type { ChartThreshold } from '../../core/chart/types.js';
import type { ViewMeasure } from '../../core/statistics/view-calculation.js';
import { stdAround, type Wording } from '../../core/utils/wording.js';
import {
  DATA_VIEW_GROUP_BY,
  DATA_VIEW_STATS_AVERAGE,
  DATA_VIEW_STATS_MAX,
  DATA_VIEW_STATS_MIN,
  DATA_VIEW_STATS_SUM,
} from '../../translations.js';
import type { ChartViewUILogic } from './chart-view.js';
import type { ChartSettings } from './define.js';
import {
  type ChartFieldKind,
  CHART_TYPE_WORDINGS,
  compatibleTypes,
  measureOf,
  readerTimeZone,
  splitApplies,
  thresholdApplies,
} from './settings.js';
import { thresholdForm } from './threshold-form.js';
import {
  CHART_ACCENT,
  CHART_AXIS_READINGS,
  CHART_CONFIGURE,
  CHART_LABELS,
  CHART_LATITUDE,
  CHART_LEGEND,
  CHART_LONGITUDE,
  CHART_MEASURE,
  CHART_MEASURE_AVERAGE,
  CHART_MEASURE_COUNT,
  CHART_MEASURE_MAX,
  CHART_MEASURE_MIN,
  CHART_MEASURE_SUM,
  CHART_NOT_SET,
  CHART_OPTIONS,
  CHART_ORIENTATION_HORIZONTAL,
  CHART_ORIENTATION_VERTICAL,
  CHART_PERIOD_DAY,
  CHART_PERIOD_MONTH,
  CHART_PERIOD_WEEK,
  CHART_SERIES,
  CHART_SERIES_COMBINED,
  CHART_SERIES_PER_ROW,
  CHART_SORT_ASCENDING,
  CHART_SORT_DESCENDING,
  CHART_SORT_SOURCE,
  CHART_SWAP_COORDINATES,
  CHART_THRESHOLD,
  CHART_THRESHOLD_REMOVE,
  CHART_TYPE,
  CHART_X_AXIS,
} from './translations.js';

type Operation = Exclude<ViewMeasure['operation'], 'count-all'>;
type Period = 'day' | 'week' | 'month';
type Sort = 'source' | 'ascending' | 'descending';

const OPERATIONS: Record<
  Operation,
  { name: ChromeWording; of: ChromeWording }
> = {
  sum: { name: DATA_VIEW_STATS_SUM, of: CHART_MEASURE_SUM },
  average: { name: DATA_VIEW_STATS_AVERAGE, of: CHART_MEASURE_AVERAGE },
  min: { name: DATA_VIEW_STATS_MIN, of: CHART_MEASURE_MIN },
  max: { name: DATA_VIEW_STATS_MAX, of: CHART_MEASURE_MAX },
};
const PERIODS: Record<Period, ChromeWording> = {
  day: CHART_PERIOD_DAY,
  week: CHART_PERIOD_WEEK,
  month: CHART_PERIOD_MONTH,
};
const SORTS: Record<Sort, ChromeWording> = {
  source: CHART_SORT_SOURCE,
  ascending: CHART_SORT_ASCENDING,
  descending: CHART_SORT_DESCENDING,
};
/** A threshold starts in the palette's alert colour; the user may change it. */
const THRESHOLD_ACCENT = 'red';

type Field = { id: string; kind: ChartFieldKind; name: string };

const swatch = (value: string) =>
  html`<span
    aria-hidden="true"
    style=${styleMap({
      display: 'inline-block',
      width: '12px',
      height: '12px',
      borderRadius: '4px',
      backgroundColor: value,
    })}
  ></span>`;

/** One question of the chart: its current answer, its choices one level down. */
function entry(
  testId: string,
  name: string,
  value: string,
  items: MenuConfig[]
): MenuConfig {
  return menu.subMenu({
    name,
    testId,
    postfix: html`<div style=${styleMap({ fontSize: '14px' })}>${value}</div>`,
    options: { items },
  });
}

const fieldName = (fields: readonly Field[], id: string | undefined) =>
  fields.find(field => field.id === id)?.name;

/** The chart's own entry of its view settings, beside "Layout". */
export function chartSettingsEntry(
  target: PopupTarget,
  logic: ChartViewUILogic,
  reopen: () => void,
  wording: Wording
): MenuConfig {
  const settings = logic.view.settings$.peek();
  return menu.action({
    name: wording(CHART_CONFIGURE),
    prefix: ChartPanelIcon(),
    testId: 'dv-view-setting-chart',
    postfix: html`<div style=${styleMap({ fontSize: '14px' })}>
        ${settings ? wording(CHART_TYPE_WORDINGS[settings.type]) : ''}
      </div>
      ${ArrowRightSmallIcon()}`,
    select: () => popChartConfig(target, logic, wording, reopen),
  });
}

/**
 * The chart's configuration (D1, D3, G), in the toolbar where a table has
 * "New" and in the view settings (PO, recette 2026-12-16: no editing bar in
 * the chart's body): one entry per question, each listing the choices this
 * schema allows, the chart redrawing on each pick (the preview IS the view).
 * Filter, sort and search are the toolbar's, as in every view. Nothing in a
 * read-only view: showing the data and the help stay under the chart.
 */
export function popChartConfig(
  target: PopupTarget,
  logic: ChartViewUILogic,
  wording: Wording,
  onBack?: () => void
) {
  const std = stdAround(target.element);
  const items = chartConfigItems(
    logic,
    wording,
    std ? formatLocale(std) : undefined
  );
  if (!items.length) return;
  popMenu(target, {
    options: {
      title: { text: wording(CHART_CONFIGURE), onBack },
      testId: 'dv-chart-config',
      items,
    },
  });
}

/** `locale` writes a stored threshold back as the reader types numbers. */
export function chartConfigItems(
  logic: ChartViewUILogic,
  wording: Wording,
  locale = 'en-US'
): MenuConfig[] {
  const view = logic.view;
  const settings = view.settings$.peek();
  if (view.readonly$.peek() || !settings) return [];
  const fields = logic.fields$.peek();
  const readings = view.hasReadings$.peek();
  // Read at the pick, not at the opening: a switch keeps the menu open, and a
  // second one must not write back what the first changed.
  const apply = (patch: Partial<ChartSettings>) => {
    const current = view.settings$.peek();
    if (current) logic.apply({ ...current, ...patch } as ChartSettings);
  };
  const items = [
    entry(
      'dv-chart-type',
      wording(CHART_TYPE),
      wording(CHART_TYPE_WORDINGS[settings.type]),
      compatibleTypes(fields, readings).map(type =>
        menu.action({
          name: wording(CHART_TYPE_WORDINGS[type]),
          isSelected: type === settings.type,
          select: () => logic.retype(type),
        })
      )
    ),
  ];
  if (settings.type !== 'map') {
    items.push(measureEntry(settings, fields, wording, apply));
  }
  items.push(...axisEntries(settings, fields, wording, apply, readings));
  const series = seriesEntry(settings, wording, apply);
  if (series) items.push(series);
  const options = optionsEntry(
    settings,
    wording,
    locale,
    () => view.settings$.peek(),
    apply
  );
  if (options) items.push(options);
  return items;
}

/** A readings line of a numeric measure: the rows combined, or one line each. */
function seriesEntry(
  settings: ChartSettings,
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void
): MenuConfig | undefined {
  if (settings.type !== 'line' || !splitApplies(settings)) return;
  const split = !!settings.splitByRow;
  return entry(
    'dv-chart-series',
    wording(CHART_SERIES),
    wording(split ? CHART_SERIES_PER_ROW : CHART_SERIES_COMBINED),
    [
      menu.action({
        name: wording(CHART_SERIES_COMBINED),
        testId: 'dv-chart-series-combined',
        isSelected: !split,
        select: () => apply({ splitByRow: false }),
      }),
      menu.action({
        name: wording(CHART_SERIES_PER_ROW),
        testId: 'dv-chart-series-per-row',
        isSelected: split,
        select: () => apply({ splitByRow: true }),
      }),
    ]
  );
}

function measureText(
  measure: ViewMeasure,
  fields: readonly Field[],
  wording: Wording
) {
  if (measure.operation === 'count-all') return wording(CHART_MEASURE_COUNT);
  return wording(OPERATIONS[measure.operation].of, {
    property: fieldName(fields, measure.propertyId) ?? '?',
  });
}

function measureEntry(
  settings: ChartSettings,
  fields: readonly Field[],
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void
) {
  const measure = measureOf(settings);
  const numbers = fields.filter(field => field.kind === 'number');
  return entry(
    'dv-chart-measure',
    wording(CHART_MEASURE),
    measureText(measure, fields, wording),
    [
      menu.action({
        name: wording(CHART_MEASURE_COUNT),
        isSelected: measure.operation === 'count-all',
        select: () => apply({ measure: { operation: 'count-all' } }),
      }),
      ...(Object.keys(OPERATIONS) as Operation[]).map(operation =>
        menu.subMenu({
          name: wording(OPERATIONS[operation].name),
          hide: () => !numbers.length,
          isSelected: measure.operation === operation,
          options: {
            items: numbers.map(field =>
              menu.action({
                name: field.name,
                isSelected:
                  measure.operation === operation &&
                  measure.propertyId === field.id,
                select: () =>
                  apply({ measure: { operation, propertyId: field.id } }),
              })
            ),
          },
        })
      ),
    ]
  );
}

function fieldItems(
  candidates: readonly Field[],
  selected: string | undefined,
  pick: (id: string) => void
) {
  return candidates.map(field =>
    menu.action({
      name: field.name,
      isSelected: field.id === selected,
      select: () => pick(field.id),
    })
  );
}

function axisEntries(
  settings: ChartSettings,
  fields: readonly Field[],
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void,
  readings: boolean
): MenuConfig[] {
  if (settings.type === 'bar' || settings.type === 'donut') {
    const categories = fields.filter(
      f => f.kind === 'tag' || f.kind === 'boolean'
    );
    const sort = settings.sort ?? 'source';
    return [
      entry(
        'dv-chart-group-by',
        wording(DATA_VIEW_GROUP_BY),
        fieldName(fields, settings.groupBy) ?? wording(CHART_NOT_SET),
        [
          ...fieldItems(categories, settings.groupBy, groupBy =>
            apply({ groupBy })
          ),
          menu.group({
            items: (Object.keys(SORTS) as Sort[]).map(key =>
              menu.action({
                name: wording(SORTS[key]),
                isSelected: key === sort,
                select: () => apply({ sort: key }),
              })
            ),
          }),
          ...(settings.type === 'bar'
            ? [
                menu.group({
                  items: (['vertical', 'horizontal'] as const).map(
                    orientation =>
                      menu.action({
                        name: wording(
                          orientation === 'vertical'
                            ? CHART_ORIENTATION_VERTICAL
                            : CHART_ORIENTATION_HORIZONTAL
                        ),
                        isSelected:
                          (settings.orientation ?? 'vertical') === orientation,
                        select: () => apply({ orientation }),
                      })
                  ),
                }),
              ]
            : []),
        ]
      ),
    ];
  }
  if (settings.type === 'line') {
    const axis = settings.axis;
    const dates = fields.filter(field => field.kind === 'date');
    const value =
      axis.kind === 'readings'
        ? wording(CHART_AXIS_READINGS)
        : `${fieldName(fields, axis.propertyId) ?? wording(CHART_NOT_SET)} · ${wording(PERIODS[axis.period])}`;
    return [
      entry('dv-chart-x-axis', wording(CHART_X_AXIS), value, [
        // D5: the source's own readings, offered only where it keeps them.
        ...(readings
          ? [
              menu.action({
                name: wording(CHART_AXIS_READINGS),
                isSelected: axis.kind === 'readings',
                select: () => apply({ axis: { kind: 'readings' } }),
              }),
            ]
          : []),
        ...fieldItems(
          dates,
          axis.kind === 'date' ? axis.propertyId : undefined,
          propertyId =>
            apply({
              axis:
                axis.kind === 'date'
                  ? { ...axis, propertyId }
                  : {
                      kind: 'date',
                      propertyId,
                      period: 'month',
                      timeZone: readerTimeZone(),
                    },
            })
        ),
        ...(axis.kind === 'date'
          ? [
              menu.group({
                items: (Object.keys(PERIODS) as Period[]).map(period =>
                  menu.action({
                    name: wording(PERIODS[period]),
                    isSelected: period === axis.period,
                    select: () => apply({ axis: { ...axis, period } }),
                  })
                ),
              }),
            ]
          : []),
      ]),
    ];
  }
  if (settings.type === 'map') {
    const numbers = fields.filter(field => field.kind === 'number');
    // Two independent questions (P4 recette): a pick never moves the other
    // coordinate. The same column for both is refused by the engine (G), the
    // chart then asks to be configured and both entries stay here to fix it.
    const assign = (role: 'latitudeId' | 'longitudeId', id: string) =>
      apply({ [role]: id });
    return [
      entry(
        'dv-chart-latitude',
        wording(CHART_LATITUDE),
        fieldName(fields, settings.latitudeId) ?? wording(CHART_NOT_SET),
        fieldItems(numbers, settings.latitudeId, id => assign('latitudeId', id))
      ),
      entry(
        'dv-chart-longitude',
        wording(CHART_LONGITUDE),
        fieldName(fields, settings.longitudeId) ?? wording(CHART_NOT_SET),
        fieldItems(numbers, settings.longitudeId, id =>
          assign('longitudeId', id)
        )
      ),
      // Swapping the two in one gesture, never through an invalid half-step.
      menu.action({
        name: wording(CHART_SWAP_COORDINATES),
        testId: 'dv-chart-swap-coordinates',
        select: () =>
          apply({
            latitudeId: settings.longitudeId,
            longitudeId: settings.latitudeId,
          }),
      }),
    ];
  }
  return [];
}

function colorName(wording: Wording, name: string) {
  const pair = COLOR_NAME_WORDINGS[name];
  return pair ? wording(pair) : name;
}

function accentItems(
  selected: string | undefined,
  pick: (accent: string) => void,
  wording: Wording
) {
  return ICON_COLORS.map(color =>
    menu.action({
      name: colorName(wording, color.name),
      prefix: swatch(color.value),
      isSelected: color.name === selected,
      select: () => pick(color.name),
    })
  );
}

/** Built at each render: a sub-menu reopened in the same menu reads the stored threshold. */
const lazy =
  (build: () => MenuConfig): MenuConfig =>
  (m, index) =>
    build()(m, index);

function thresholdItems(
  current: () => ChartThreshold | undefined,
  wording: Wording,
  locale: string,
  apply: (patch: Partial<ChartSettings>) => void
): MenuConfig[] {
  const save = (threshold: ChartThreshold | undefined) =>
    apply({ threshold } as Partial<ChartSettings>);
  return [
    thresholdForm({
      current,
      save,
      accent: THRESHOLD_ACCENT,
      locale,
      wording,
    }),
    lazy(() =>
      menu.subMenu({
        name: wording(CHART_ACCENT),
        hide: () => !current(),
        options: {
          items: accentItems(
            current()?.accent,
            accent => {
              const threshold = current();
              if (threshold) save({ ...threshold, accent });
            },
            wording
          ),
        },
      })
    ),
    menu.action({
      name: wording(CHART_THRESHOLD_REMOVE),
      testId: 'dv-chart-threshold-remove',
      class: { 'delete-item': true },
      hide: () => !current(),
      select: () => save(undefined),
    }),
  ];
}

function optionsEntry(
  settings: ChartSettings,
  wording: Wording,
  locale: string,
  current: () => ChartSettings | undefined,
  apply: (patch: Partial<ChartSettings>) => void
): MenuConfig | undefined {
  if (settings.type === 'number') return;
  const threshold = () => {
    const stored = current();
    return stored && 'threshold' in stored ? stored.threshold : undefined;
  };
  // A legend names the slices of a donut, the rows of a line per row.
  const legend =
    settings.type === 'donut' ||
    (settings.type === 'line' && !!settings.splitByRow);
  return entry('dv-chart-options', wording(CHART_OPTIONS), '', [
    menu.toggleSwitch({
      name: wording(CHART_LABELS),
      on: !!settings.labels,
      onChange: labels => apply({ labels }),
    }),
    ...(legend
      ? [
          menu.toggleSwitch({
            name: wording(CHART_LEGEND),
            on: settings.legend ?? true,
            onChange: legend => apply({ legend }),
          }),
        ]
      : []),
    menu.subMenu({
      name: wording(CHART_ACCENT),
      options: {
        items: accentItems(
          settings.accent,
          accent => apply({ accent }),
          wording
        ),
      },
    }),
    // D6: offered on a numeric axis only, hidden on a donut or a map.
    ...(thresholdApplies(settings.type)
      ? [
          menu.subMenu({
            name: wording(CHART_THRESHOLD),
            testId: 'dv-chart-threshold',
            options: {
              items: thresholdItems(threshold, wording, locale, apply),
            },
          }),
        ]
      : []),
  ]);
}
