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
import { ArrowRightSmallIcon } from '@blocksuite/icons/lit';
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
import { chartIcon, chartTypeIcon } from './chart-icons.js';
import type { ChartViewUILogic } from './chart-view.js';
import type { ChartSettings } from './define.js';
import { mapDisplayEntries, type MapUpdate } from './map-config.js';
import {
  keepMapDisplay,
  type MapSettings,
  categoriesOf,
  type ChartField,
  CHART_TYPE_FAMILIES,
  CHART_TYPE_WORDINGS,
  compatibleTypes,
  type FlowMode,
  flowModeOf,
  legendApplies,
  measureApplies,
  measureOf,
  measureOperations,
  numbersOf,
  readerTimeZone,
  relationsOf,
  splitApplies,
  stagesOf,
  switchFlow,
  thresholdApplies,
} from './settings.js';
import { thresholdForm } from './threshold-form.js';
import {
  CHART_ACCENT,
  CHART_ARROWS,
  CHART_AXIS_READINGS,
  CHART_CONFIGURE,
  CHART_DISTRIBUTION,
  CHART_FLOW,
  CHART_FLOW_BETWEEN,
  CHART_FLOW_FROM,
  CHART_FLOW_STAGE,
  CHART_FLOW_STAGES,
  CHART_FLOW_TO,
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
  CHART_NONE,
  CHART_NOT_SET,
  CHART_OPTIONS,
  CHART_ORIENTATION_HORIZONTAL,
  CHART_ORIENTATION_VERTICAL,
  CHART_PERIOD_DAY,
  CHART_PERIOD_MONTH,
  CHART_PERIOD_WEEK,
  CHART_RELATION,
  CHART_SERIES,
  CHART_SERIES_COMBINED,
  CHART_SERIES_PER_ROW,
  CHART_SORT_ASCENDING,
  CHART_SORT_DESCENDING,
  CHART_SORT_SOURCE,
  CHART_SUB_GROUP_BY,
  CHART_SWAP_AXES,
  CHART_SWAP_COORDINATES,
  CHART_SWAP_FLOW,
  CHART_THRESHOLD,
  CHART_THRESHOLD_REMOVE,
  CHART_TYPE,
  CHART_X,
  CHART_X_AXIS,
  CHART_Y,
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
const FLOW_MODES: Record<FlowMode, ChromeWording> = {
  between: CHART_FLOW_BETWEEN,
  stages: CHART_FLOW_STAGES,
};

type Field = ChartField & { name: string };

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
  items: MenuConfig[],
  search?: string
): MenuConfig {
  return menu.subMenu({
    name,
    testId,
    postfix: html`<div style=${styleMap({ fontSize: '14px' })}>${value}</div>`,
    options: search ? { items, search: { placeholder: search } } : { items },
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
    prefix: chartIcon(settings),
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
  const compatible = compatibleTypes(fields, readings);
  const items = [
    entry(
      'dv-chart-type',
      wording(CHART_TYPE),
      wording(CHART_TYPE_WORDINGS[settings.type]),
      CHART_TYPE_FAMILIES.map(family =>
        family.filter(type => compatible.includes(type))
      )
        .filter(family => family.length)
        .map(family =>
          menu.group({
            items: family.map(type =>
              menu.action({
                name: wording(CHART_TYPE_WORDINGS[type]),
                prefix: chartTypeIcon(type),
                testId: `dv-chart-type-${type}`,
                isSelected: type === settings.type,
                select: () => logic.retype(type),
              })
            ),
          })
        )
    ),
  ];
  if (measureApplies(settings.type)) {
    items.push(measureEntry(settings, fields, wording, apply));
  }
  // A flow's other reading replaces its properties, never merges with them.
  const replace = (next: ChartSettings | undefined) => {
    if (next) logic.apply(next);
  };
  // Every map change settles its display: a coordinate taken from the weight,
  // a zone without the stored scale, pies without a category.
  const updateMap: MapUpdate = change => {
    const current = view.settings$.peek();
    if (current?.type === 'map')
      logic.apply(keepMapDisplay(change(current), fields));
  };
  items.push(
    ...(settings.type === 'map'
      ? [
          ...coordinateEntries(settings, fields, wording, updateMap),
          ...mapDisplayEntries(
            settings,
            fields,
            wording,
            locale,
            entry,
            updateMap
          ),
        ]
      : axisEntries(settings, fields, wording, apply, readings, replace))
  );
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
  const numbers = numbersOf(fields);
  const allowed = measureOperations(settings.type);
  const operations = (Object.keys(OPERATIONS) as Operation[]).filter(
    operation => !allowed || allowed.includes(operation)
  );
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
      ...operations.map(operation =>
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

/** One property for one role: its name, or "Choose…" while unset. */
function roleEntry(
  testId: string,
  name: string,
  fields: readonly Field[],
  candidates: readonly Field[],
  selected: string | undefined,
  wording: Wording,
  pick: (id: string) => void
) {
  return entry(
    testId,
    name,
    fieldName(fields, selected) ?? wording(CHART_NOT_SET),
    fieldItems(candidates, selected, pick)
  );
}

function axisEntries(
  settings: ChartSettings,
  fields: readonly Field[],
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void,
  readings: boolean,
  replace: (settings: ChartSettings | undefined) => void
): MenuConfig[] {
  const categories = categoriesOf(fields);
  if (
    settings.type === 'bar' ||
    settings.type === 'donut' ||
    settings.type === 'pie' ||
    settings.type === 'treemap'
  ) {
    const sort = settings.sort ?? 'source';
    const subGroupBy =
      settings.type === 'treemap' ? settings.subGroupBy : undefined;
    const groupEntry = entry(
      'dv-chart-group-by',
      wording(DATA_VIEW_GROUP_BY),
      fieldName(fields, settings.groupBy) ?? wording(CHART_NOT_SET),
      [
        // A second level equal to the first would nest a group in itself.
        ...fieldItems(categories, settings.groupBy, groupBy =>
          apply(
            groupBy === subGroupBy
              ? ({ groupBy, subGroupBy: undefined } as Partial<ChartSettings>)
              : { groupBy }
          )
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
                items: (['vertical', 'horizontal'] as const).map(orientation =>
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
    );
    if (settings.type !== 'treemap') return [groupEntry];
    return [
      groupEntry,
      entry(
        'dv-chart-sub-group-by',
        wording(CHART_SUB_GROUP_BY),
        fieldName(fields, subGroupBy) ?? wording(CHART_NONE),
        [
          menu.action({
            name: wording(CHART_NONE),
            isSelected: !subGroupBy,
            select: () =>
              apply({ subGroupBy: undefined } as Partial<ChartSettings>),
          }),
          ...fieldItems(
            categories.filter(field => field.id !== settings.groupBy),
            subGroupBy,
            id => apply({ subGroupBy: id } as Partial<ChartSettings>)
          ),
        ]
      ),
    ];
  }
  if (settings.type === 'scatter' || settings.type === 'quadrant') {
    const numbers = numbersOf(fields);
    // Two independent questions, as a map's coordinates (G).
    return [
      roleEntry(
        'dv-chart-x',
        wording(CHART_X),
        fields,
        numbers,
        settings.xId,
        wording,
        xId => apply({ xId } as Partial<ChartSettings>)
      ),
      roleEntry(
        'dv-chart-y',
        wording(CHART_Y),
        fields,
        numbers,
        settings.yId,
        wording,
        yId => apply({ yId } as Partial<ChartSettings>)
      ),
      menu.action({
        name: wording(CHART_SWAP_AXES),
        testId: 'dv-chart-swap-axes',
        select: () =>
          apply({
            xId: settings.yId,
            yId: settings.xId,
          } as Partial<ChartSettings>),
      }),
    ];
  }
  if (settings.type === 'boxplot') {
    return [
      roleEntry(
        'dv-chart-group-by',
        wording(DATA_VIEW_GROUP_BY),
        fields,
        categories,
        settings.groupBy,
        wording,
        groupBy => apply({ groupBy })
      ),
      roleEntry(
        'dv-chart-distribution',
        wording(CHART_DISTRIBUTION),
        fields,
        numbersOf(fields),
        settings.propertyId,
        wording,
        propertyId => apply({ propertyId } as Partial<ChartSettings>)
      ),
    ];
  }
  if (settings.type === 'graph' || settings.type === 'chord') {
    return [
      roleEntry(
        'dv-chart-relation',
        wording(CHART_RELATION),
        fields,
        relationsOf(fields),
        settings.relationId,
        wording,
        relationId => apply({ relationId } as Partial<ChartSettings>)
      ),
    ];
  }
  if (settings.type === 'sankey') {
    return flowEntries(settings, fields, wording, apply, replace);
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
  return [];
}

function coordinateEntries(
  settings: MapSettings,
  fields: readonly Field[],
  wording: Wording,
  update: MapUpdate
): MenuConfig[] {
  const numbers = numbersOf(fields);
  // Two independent questions (P4 recette): a pick never moves the other
  // coordinate. The same column for both is refused by the engine (G), the
  // chart then asks to be configured and both entries stay here to fix it.
  const assign = (role: 'latitudeId' | 'longitudeId', id: string) =>
    update(map => ({ ...map, [role]: id }));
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
      fieldItems(numbers, settings.longitudeId, id => assign('longitudeId', id))
    ),
    // Swapping the two in one gesture, never through an invalid half-step.
    menu.action({
      name: wording(CHART_SWAP_COORDINATES),
      testId: 'dv-chart-swap-coordinates',
      select: () =>
        update(map => ({
          ...map,
          latitudeId: map.longitudeId,
          longitudeId: map.latitudeId,
        })),
    }),
  ];
}

function flowEntries(
  settings: Extract<ChartSettings, { type: 'sankey' }>,
  fields: readonly Field[],
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void,
  replace: (settings: ChartSettings | undefined) => void
): MenuConfig[] {
  const mode = flowModeOf(settings);
  const categories = categoriesOf(fields);
  const available: Record<FlowMode, boolean> = {
    between: categories.length > 1,
    stages: stagesOf(fields).length > 0,
  };
  const modes = entry(
    'dv-chart-flow',
    wording(CHART_FLOW),
    wording(FLOW_MODES[mode]),
    (Object.keys(FLOW_MODES) as FlowMode[]).map(key =>
      menu.action({
        name: wording(FLOW_MODES[key]),
        testId: `dv-chart-flow-${key}`,
        hide: () => !available[key],
        isSelected: key === mode,
        select: () => {
          if (key !== mode) replace(switchFlow(settings, key, fields));
        },
      })
    )
  );
  if ('stageId' in settings) {
    return [
      modes,
      roleEntry(
        'dv-chart-stage',
        wording(CHART_FLOW_STAGE),
        fields,
        stagesOf(fields),
        settings.stageId,
        wording,
        stageId => apply({ stageId } as Partial<ChartSettings>)
      ),
    ];
  }
  // Independent ends, as a map's coordinates: the same property at both ends
  // is the engine's to refuse, and both entries stay here to fix it.
  return [
    modes,
    roleEntry(
      'dv-chart-flow-from',
      wording(CHART_FLOW_FROM),
      fields,
      categories,
      settings.fromId,
      wording,
      fromId => apply({ fromId } as Partial<ChartSettings>)
    ),
    roleEntry(
      'dv-chart-flow-to',
      wording(CHART_FLOW_TO),
      fields,
      categories,
      settings.toId,
      wording,
      toId => apply({ toId } as Partial<ChartSettings>)
    ),
    menu.action({
      name: wording(CHART_SWAP_FLOW),
      testId: 'dv-chart-swap-flow',
      select: () =>
        apply({
          fromId: settings.toId,
          toId: settings.fromId,
        } as Partial<ChartSettings>),
    }),
  ];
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
  const legend = legendApplies(settings);
  return entry('dv-chart-options', wording(CHART_OPTIONS), '', [
    ...(settings.type === 'map'
      ? []
      : [
          menu.toggleSwitch({
            name: wording(CHART_LABELS),
            on: !!settings.labels,
            onChange: labels => apply({ labels }),
          }),
        ]),
    ...(settings.type === 'chord'
      ? [
          menu.toggleSwitch({
            name: wording(CHART_ARROWS),
            on: !!settings.arrows,
            onChange: arrows => apply({ arrows }),
          }),
        ]
      : []),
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
