import {
  menu,
  type MenuConfig,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import { ICON_COLORS } from '@labre/affine-components/icon-picker';
import { COLOR_NAME_WORDINGS } from '@labre/affine-components/translations';
import type { ChromeWording } from '@labre/affine-shared/services';
import { ArrowDownSmallIcon, InfoIcon } from '@blocksuite/icons/lit';
import { html, nothing } from 'lit';
import { styleMap } from '@labre/global/lit';

import type { ChartThreshold } from '../../core/chart/types.js';
import type { ViewMeasure } from '../../core/statistics/view-calculation.js';
import type { Wording } from '../../core/utils/wording.js';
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
  thresholdApplies,
} from './settings.js';
import {
  CHART_ACCENT,
  CHART_AXIS_READINGS,
  CHART_HELP,
  CHART_HIDE_DATA,
  CHART_LABELS,
  CHART_LATITUDE,
  CHART_LEGEND,
  CHART_LONGITUDE,
  CHART_MAP_HINT,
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
  CHART_SHOW_DATA,
  CHART_SORT_ASCENDING,
  CHART_SORT_DESCENDING,
  CHART_SORT_SOURCE,
  CHART_THRESHOLD,
  CHART_THRESHOLD_LABEL,
  CHART_THRESHOLD_REMOVE,
  CHART_THRESHOLD_VALUE,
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

function chip(
  testId: string,
  name: string,
  value: string,
  items: () => MenuConfig[]
) {
  return html`<button
    class="dv-chart-chip"
    data-testid="${testId}"
    aria-haspopup="menu"
    @click="${(event: MouseEvent) => {
      popMenu(popupTargetFromElement(event.currentTarget as HTMLElement), {
        options: { items: items() },
      });
    }}"
  >
    <span class="dv-chart-chip-name">${name}</span>
    <span>${value}</span>${ArrowDownSmallIcon()}
  </button>`;
}

const fieldName = (fields: readonly Field[], id: string | undefined) =>
  fields.find(field => field.id === id)?.name;

/**
 * The chart's editing bar (D1, D3, G): one chip per question, each opening a
 * menu of the choices this schema allows, the chart redrawing on each pick
 * (the preview IS the view). Filters and sort are the header's, as in every
 * view. Read-only, only the help and the data table remain.
 */
export function renderChartConfig(
  logic: ChartViewUILogic,
  wording: Wording,
  canShowData: boolean
) {
  const view = logic.view;
  const settings = view.settings$.value;
  const fields = logic.fields$.value;
  const readonly = view.readonly$.value;
  const showData = logic.showData$.value;
  const showHelp = logic.showHelp$.value;
  return html`<div class="dv-chart-config" data-testid="dv-chart-config">
      ${readonly || !settings ? nothing : renderChips(logic, settings, fields, wording)}
      <span class="dv-chart-spacer"></span>
      <button
        class="dv-chart-link"
        data-testid="dv-chart-help-toggle"
        aria-expanded="${showHelp}"
        aria-controls="dv-chart-help"
        @click="${logic.toggleHelp}"
      >
        ${InfoIcon()}${wording(CHART_HELP)}
      </button>
      ${
        canShowData
          ? html`<button
              class="dv-chart-link"
              data-testid="dv-chart-data-toggle"
              aria-expanded="${showData}"
              @click="${logic.toggleData}"
            >
              ${wording(showData ? CHART_HIDE_DATA : CHART_SHOW_DATA)}
            </button>`
          : nothing
      }
    </div>
    ${
      !readonly && settings?.type === 'map'
        ? html`<p class="dv-chart-note">${wording(CHART_MAP_HINT)}</p>`
        : nothing
    }`;
}

function renderChips(
  logic: ChartViewUILogic,
  settings: ChartSettings,
  fields: readonly Field[],
  wording: Wording
) {
  const apply = (patch: Partial<ChartSettings>) =>
    logic.apply({ ...settings, ...patch } as ChartSettings);
  const typeChip = chip(
    'dv-chart-type',
    wording(CHART_TYPE),
    wording(CHART_TYPE_WORDINGS[settings.type]),
    () =>
      compatibleTypes(fields, logic.view.hasReadings$.value).map(type =>
        menu.action({
          name: wording(CHART_TYPE_WORDINGS[type]),
          isSelected: type === settings.type,
          select: () => logic.retype(type),
        })
      )
  );
  return html`${typeChip}
  ${settings.type === 'map' ? nothing : measureChip(settings, fields, wording, apply)}
  ${axisChips(settings, fields, wording, apply, logic.view.hasReadings$.value)}
  ${optionsChip(settings, wording, apply)}`;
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

function measureChip(
  settings: ChartSettings,
  fields: readonly Field[],
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void
) {
  const measure = measureOf(settings);
  const numbers = fields.filter(field => field.kind === 'number');
  return chip(
    'dv-chart-measure',
    wording(CHART_MEASURE),
    measureText(measure, fields, wording),
    () => [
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

function axisChips(
  settings: ChartSettings,
  fields: readonly Field[],
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void,
  readings: boolean
) {
  if (settings.type === 'bar' || settings.type === 'donut') {
    const categories = fields.filter(
      f => f.kind === 'tag' || f.kind === 'boolean'
    );
    const sort = settings.sort ?? 'source';
    return chip(
      'dv-chart-group-by',
      wording(DATA_VIEW_GROUP_BY),
      fieldName(fields, settings.groupBy) ?? wording(CHART_NOT_SET),
      () => [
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
  }
  if (settings.type === 'line') {
    const axis = settings.axis;
    const dates = fields.filter(field => field.kind === 'date');
    const value =
      axis.kind === 'readings'
        ? wording(CHART_AXIS_READINGS)
        : `${fieldName(fields, axis.propertyId) ?? wording(CHART_NOT_SET)} · ${wording(PERIODS[axis.period])}`;
    return chip('dv-chart-x-axis', wording(CHART_X_AXIS), value, () => [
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
    ]);
  }
  if (settings.type === 'map') {
    const numbers = fields.filter(field => field.kind === 'number');
    // A pick equal to the other coordinate swaps them: never one column for
    // both (the engine refuses it, G asks for two components).
    const assign = (role: 'latitudeId' | 'longitudeId', id: string) => {
      const other = role === 'latitudeId' ? 'longitudeId' : 'latitudeId';
      apply(
        id === settings[other]
          ? { [role]: id, [other]: settings[role] }
          : { [role]: id }
      );
    };
    return html`${chip(
      'dv-chart-latitude',
      wording(CHART_LATITUDE),
      fieldName(fields, settings.latitudeId) ?? wording(CHART_NOT_SET),
      () =>
        fieldItems(numbers, settings.latitudeId, id => assign('latitudeId', id))
    )}
    ${chip(
      'dv-chart-longitude',
      wording(CHART_LONGITUDE),
      fieldName(fields, settings.longitudeId) ?? wording(CHART_NOT_SET),
      () =>
        fieldItems(numbers, settings.longitudeId, id =>
          assign('longitudeId', id)
        )
    )}`;
  }
  return nothing;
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

function thresholdItems(
  threshold: ChartThreshold | undefined,
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void
): MenuConfig[] {
  const set = (patch: Partial<ChartThreshold>) => {
    const next = {
      value: threshold?.value ?? 0,
      label: threshold?.label ?? '',
      accent: threshold?.accent ?? THRESHOLD_ACCENT,
      ...patch,
    };
    apply({ threshold: next } as Partial<ChartSettings>);
  };
  return [
    menu.input({
      placeholder: wording(CHART_THRESHOLD_VALUE),
      initialValue: threshold ? String(threshold.value) : '',
      testId: 'dv-chart-threshold-value',
      // Refused, the field stays open: a threshold is a finite number.
      onEnter: value => {
        const number = Number(value.trim().replace(',', '.'));
        if (!value.trim() || !Number.isFinite(number)) return false;
        set({ value: number });
        return;
      },
    }),
    menu.input({
      placeholder: wording(CHART_THRESHOLD_LABEL),
      initialValue: threshold?.label ?? '',
      testId: 'dv-chart-threshold-label',
      onEnter: value => {
        if (!threshold) return false;
        set({ label: value.trim() });
        return;
      },
    }),
    menu.subMenu({
      name: wording(CHART_ACCENT),
      hide: () => !threshold,
      options: {
        items: accentItems(
          threshold?.accent,
          accent => set({ accent }),
          wording
        ),
      },
    }),
    menu.action({
      name: wording(CHART_THRESHOLD_REMOVE),
      hide: () => !threshold,
      select: () => apply({ threshold: undefined } as Partial<ChartSettings>),
    }),
  ];
}

function optionsChip(
  settings: ChartSettings,
  wording: Wording,
  apply: (patch: Partial<ChartSettings>) => void
) {
  if (settings.type === 'number') return nothing;
  const threshold = 'threshold' in settings ? settings.threshold : undefined;
  return chip('dv-chart-options', wording(CHART_OPTIONS), '', () => [
    menu.toggleSwitch({
      name: wording(CHART_LABELS),
      on: !!settings.labels,
      onChange: labels => apply({ labels }),
    }),
    ...(settings.type === 'donut'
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
            options: { items: thresholdItems(threshold, wording, apply) },
          }),
        ]
      : []),
  ]);
}
