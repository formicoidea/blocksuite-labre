import { menu, type MenuConfig } from '@labre/affine-components/context-menu';
import type { ChromeWording } from '@labre/affine-shared/services';

import type { MapDisplay } from '../../core/chart/types.js';
import type { Wording } from '../../core/utils/wording.js';
import {
  CHART_MAP_CATEGORY,
  CHART_MAP_CLUSTERS,
  CHART_MAP_DISPLAY,
  CHART_MAP_LEVEL,
  CHART_MAP_LEVEL_AUTO,
  CHART_MAP_LEVEL_CONTINENT,
  CHART_MAP_LEVEL_COUNTRY,
  CHART_MAP_LEVEL_REGION,
  CHART_MAP_PIES,
  CHART_MAP_POINTS,
  CHART_MAP_WORLD,
  CHART_MAP_ZONE,
  CHART_MAP_ZONE_SEARCH,
} from './map-config-wordings.js';
import {
  categoriesOf,
  type ChartField,
  MAP_ZONES,
  type MapLevel,
  mapLevels,
  type MapSettings,
  type MapZone,
  mapZoneOf,
  numbersOf,
} from './settings.js';
import {
  CHART_MEASURE,
  CHART_MEASURE_COUNT,
  CHART_MEASURE_SUM,
  CHART_NOT_SET,
} from './translations.js';

type Field = ChartField & { name: string };
type Mode = MapDisplay['mode'];
/** `chart-config`'s question: its answer shown, its choices one level down. */
type MapEntry = (
  testId: string,
  name: string,
  value: string,
  items: MenuConfig[],
  search?: string
) => MenuConfig;
/** Changes the stored map read at the pick; the caller settles what it implies. */
export type MapUpdate = (change: (map: MapSettings) => MapSettings) => void;

const MODES: Record<Mode, ChromeWording> = {
  points: CHART_MAP_POINTS,
  clusters: CHART_MAP_CLUSTERS,
  pies: CHART_MAP_PIES,
};
const LEVELS: Record<MapLevel, ChromeWording> = {
  auto: CHART_MAP_LEVEL_AUTO,
  continent: CHART_MAP_LEVEL_CONTINENT,
  country: CHART_MAP_LEVEL_COUNTRY,
  region: CHART_MAP_LEVEL_REGION,
};

const zoneName = (zone: MapZone, locale: string) =>
  (locale.startsWith('fr') && zone.nameFr) || zone.name;

const fieldName = (fields: readonly Field[], id: string | undefined) =>
  fields.find(field => field.id === id)?.name;

/**
 * What a map draws beyond its coordinates: each row's point, groups summed
 * by zone, or a pie of one exclusive property per zone. A selected area
 * also filters individual points. Only groups use scale and weight. Each
 * question shows only where its answer changes the drawing.
 */
export function mapDisplayEntries(
  settings: MapSettings,
  fields: readonly Field[],
  wording: Wording,
  locale: string,
  entry: MapEntry,
  update: MapUpdate
): MenuConfig[] {
  const shown: MapDisplay = settings.mapDisplay ?? { mode: 'points' };
  const set = (patch: Partial<MapDisplay>) =>
    update(map => ({
      ...map,
      mapDisplay: { mode: 'points', ...map.mapDisplay, ...patch },
    }));
  const categories = categoriesOf(fields);
  const modes = entry(
    'dv-chart-map-display',
    wording(CHART_MAP_DISPLAY),
    wording(MODES[shown.mode]),
    (Object.keys(MODES) as Mode[]).map(mode =>
      menu.action({
        name: wording(MODES[mode]),
        testId: `dv-chart-map-display-${mode}`,
        hide: () => mode === 'pies' && !categories.length,
        isSelected: mode === shown.mode,
        select: () => set({ mode }),
      })
    )
  );
  const zone = mapZoneOf(shown.zoneId);
  const items = [modes, zoneEntry(zone, wording, locale, entry, set)];
  if (shown.mode === 'points') return items;
  const levels = mapLevels(zone);
  const level = shown.level ?? 'auto';
  if (levels.length) {
    items.push(
      entry(
        'dv-chart-map-level',
        wording(CHART_MAP_LEVEL),
        wording(LEVELS[level]),
        levels.map(key =>
          menu.action({
            name: wording(LEVELS[key]),
            testId: `dv-chart-map-level-${key}`,
            isSelected: key === level,
            select: () => set({ level: key }),
          })
        )
      )
    );
  }
  if (shown.mode === 'pies') {
    items.push(
      entry(
        'dv-chart-map-category',
        wording(CHART_MAP_CATEGORY),
        fieldName(fields, shown.categoryId) ?? wording(CHART_NOT_SET),
        categories.map(field =>
          menu.action({
            name: field.name,
            isSelected: field.id === shown.categoryId,
            select: () => set({ categoryId: field.id }),
          })
        )
      )
    );
  }
  // A sum over a coordinate means nothing: only the other numbers weigh.
  const weights = numbersOf(fields).filter(
    field =>
      field.id !== settings.latitudeId && field.id !== settings.longitudeId
  );
  if (!weights.length) return items;
  const weighed = fieldName(weights, shown.weightId);
  items.push(
    entry(
      'dv-chart-map-weight',
      wording(CHART_MEASURE),
      weighed
        ? wording(CHART_MEASURE_SUM, { property: weighed })
        : wording(CHART_MEASURE_COUNT),
      [
        menu.action({
          name: wording(CHART_MEASURE_COUNT),
          testId: 'dv-chart-map-weight-count',
          isSelected: !weighed,
          select: () => set({ weightId: undefined }),
        }),
        ...weights.map(field =>
          menu.action({
            name: wording(CHART_MEASURE_SUM, { property: field.name }),
            isSelected: field.id === shown.weightId,
            select: () => set({ weightId: field.id }),
          })
        ),
      ]
    )
  );
  return items;
}

/**
 * The zone whose parts are grouped, found by name in the reader's language:
 * the world (leaving any zone), then the continents, then the countries.
 */
function zoneEntry(
  zone: MapZone | undefined,
  wording: Wording,
  locale: string,
  entry: MapEntry,
  set: (patch: Partial<MapDisplay>) => void
): MenuConfig {
  const choice = (candidate: MapZone) =>
    menu.action({
      name: zoneName(candidate, locale),
      testId: `dv-chart-map-zone-${candidate.id}`,
      isSelected: candidate.id === zone?.id,
      select: () => set({ zoneId: candidate.id }),
    });
  const byName = (a: MapZone, b: MapZone) =>
    zoneName(a, locale).localeCompare(zoneName(b, locale), locale);
  const of = (level: MapZone['level']) =>
    MAP_ZONES.filter(candidate => candidate.level === level).sort(byName);
  return entry(
    'dv-chart-map-zone',
    wording(CHART_MAP_ZONE),
    zone ? zoneName(zone, locale) : wording(CHART_MAP_WORLD),
    [
      menu.action({
        name: wording(CHART_MAP_WORLD),
        testId: 'dv-chart-map-zone-world',
        isSelected: !zone,
        select: () => set({ zoneId: undefined }),
      }),
      menu.group({ items: of('continent').map(choice) }),
      menu.group({ items: of('country').map(choice) }),
    ],
    wording(CHART_MAP_ZONE_SEARCH)
  );
}
