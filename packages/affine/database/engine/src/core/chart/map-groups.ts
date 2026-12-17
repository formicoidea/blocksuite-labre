import { geographicBounds, initialMapLevel } from './geography/scale.js';
import {
  categoryLabel,
  categoryOf,
  isCategory,
  type Category,
  type Complete,
  type Failure,
  type Rows,
} from './groups.js';
import type {
  ChartExclusion,
  ChartPoint,
  ChartQuery,
  MapDisplay,
  MapGeography,
  MapZone,
} from './types.js';

type MapQuery = Extract<ChartQuery, { type: 'map' }>;
type Coordinates = NonNullable<ChartPoint['coordinates']>;

/** Inactive settings must neither request access nor cause a cell read. */
export function mapInputs(display?: MapDisplay) {
  return {
    categoryId: display?.mode === 'pies' ? display.categoryId : undefined,
    weightId: display?.mode === 'points' ? undefined : display?.weightId,
  };
}

function coordinates(
  rows: Rows,
  query: MapQuery,
  rowId: string
): Coordinates | ChartExclusion['reason'] {
  const latitude = rows.cell(rowId, query.latitudeId);
  if (
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    Math.abs(latitude) > 90
  )
    return latitude == null ? 'missing-latitude' : 'invalid-latitude';
  const longitude = rows.cell(rowId, query.longitudeId);
  if (
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    Math.abs(longitude) > 180
  )
    return longitude == null ? 'missing-longitude' : 'invalid-longitude';
  return [longitude, latitude];
}

function groupingLevel(
  requested: MapZone['level'],
  scope?: MapZone
): MapZone['level'] {
  // A selected area asks for its breakdown even at the widest zoom.
  if (scope?.level === 'country') return 'region';
  if (scope && requested === 'continent') return 'country';
  return requested;
}

function locate(
  geography: MapGeography,
  position: Coordinates,
  level: MapZone['level'],
  known?: MapZone
) {
  if (known?.level === level) return known;
  const zone = geography.locateZone(position, level);
  if (zone || level !== 'region') return zone;
  return known?.level === 'country'
    ? known
    : geography.locateZone(position, 'country');
}

type Contribution = {
  rowId: string;
  position: Coordinates;
  weight: number;
  category: Category;
};

function accumulate(rows: Rows, result: Complete, categoryId?: string) {
  const groups = new Map<
    string,
    { total: number; parts: Map<Category, ChartPoint> }
  >();
  return (zone: MapZone, input: Contribution): Failure | undefined => {
    const { rowId, weight } = input;
    const category = categoryId ? input.category : zone.id;
    let group = groups.get(zone.id);
    if (!group) {
      group = { total: 0, parts: new Map() };
      groups.set(zone.id, group);
    }
    // A pie's total can overflow even when every individual slice is finite.
    group.total += weight;
    if (!Number.isFinite(group.total)) return { status: 'error' };
    const part = group.parts.get(category);
    if (part) {
      part.value = (part.value ?? 0) + weight;
      part.rowIds.push(rowId);
      return;
    }
    const { id, name, nameFr, level } = zone;
    const next: ChartPoint = {
      key: 'map:' + JSON.stringify([level, id, categoryId, category]),
      label: categoryId ? categoryLabel(rows, categoryId, category) : name,
      category,
      zone: { id, name, nameFr, level },
      coordinates: [...zone.center],
      value: weight,
      missing: 0,
      rowIds: [rowId],
    };
    group.parts.set(category, next);
    result.points.push(next);
    return;
  };
}

/** Keep the atlas out of the headless entry and individual point maps (ADR 0064). */
export function mapPoints(
  rows: Rows,
  query: MapQuery,
  result: Complete,
  geography?: MapGeography
): Failure | undefined {
  const { latitudeId, longitudeId, mapDisplay: display } = query;
  const grouped = display && display.mode !== 'points';
  const scope = display?.zoneId
    ? geography?.zones.find(zone => zone.id === display.zoneId)
    : undefined;
  if ((grouped && !geography) || (display?.zoneId && !scope))
    return { status: 'unavailable' };
  // Regions are the finest breakdown. Only continents and countries can be parents.
  if (scope?.level === 'region')
    return { status: 'invalid', reason: 'configuration' };
  const requested =
    display?.level && display.level !== 'auto'
      ? display.level
      : geography?.level;
  if (grouped && requested && requested !== 'auto')
    result.mapLevel = groupingLevel(requested, scope);
  const { categoryId, weightId } = mapInputs(display);
  if (
    rows.kind(latitudeId) !== 'number' ||
    rows.kind(longitudeId) !== 'number' ||
    (categoryId && !isCategory(rows, categoryId)) ||
    (weightId && rows.kind(weightId) !== 'number')
  )
    return { status: 'invalid', reason: 'incompatible-property' };

  const bounds = geographicBounds();
  const add = accumulate(rows, result, categoryId);
  const pending: (Contribution & { country: MapZone })[] = [];
  for (const rowId of rows.rowIds) {
    const position = coordinates(rows, query, rowId);
    if (typeof position === 'string') {
      result.excluded.push({ rowId, reason: position });
      continue;
    }
    if (scope) {
      const area = geography?.locateZone(position, scope.level);
      if (area?.id !== scope.id) {
        result.excluded.push({
          rowId,
          reason: area ? 'outside-zone' : 'unmapped-zone',
        });
        continue;
      }
    }
    if (!grouped || !geography) {
      result.points.push({
        key: 'row:' + rowId,
        label: null,
        value: null,
        missing: 0,
        rowIds: [rowId],
        coordinates: position,
      });
      continue;
    }
    // At first fit, establish land membership before any coordinate can
    // widen the extent. Reuse that country if the chosen level permits.
    const zone = locate(
      geography,
      position,
      result.mapLevel ?? 'country',
      scope
    );
    if (!zone) {
      result.excluded.push({ rowId, reason: 'unmapped-zone' });
      continue;
    }

    const weight = weightId ? rows.cell(rowId, weightId) : 1;
    if (typeof weight !== 'number' || !Number.isFinite(weight) || weight < 0) {
      result.excluded.push({
        rowId,
        reason: weight == null ? 'missing-value' : 'invalid-value',
      });
      continue;
    }
    const category = categoryId
      ? categoryOf(rows, categoryId, rows.cell(rowId, categoryId))
      : null;
    if (category === undefined) {
      result.excluded.push({ rowId, reason: 'invalid-value' });
      continue;
    }
    // A zero remains available in the table and drilldown but draws no mark.
    if (weight > 0) bounds.add(position);
    if (!result.mapLevel) {
      pending.push({ rowId, position, weight, category, country: zone });
      continue;
    }
    const failure = add(zone, { rowId, position, weight, category });
    if (failure) return failure;
  }
  const extent = bounds.value();
  if (extent) result.mapBounds = extent;
  if (grouped && geography && !result.mapLevel) {
    // At home a selected area fits its own outline, not only the data.
    result.mapLevel = groupingLevel(
      scope ? 'continent' : initialMapLevel(extent),
      scope
    );
    for (const input of pending) {
      const zone = locate(
        geography,
        input.position,
        result.mapLevel,
        input.country
      );
      // An admitted country must have a continent. A broken atlas cannot
      // provide a complete partition at this level.
      if (!zone) return { status: 'unavailable' };
      const failure = add(zone, input);
      if (failure) return failure;
    }
  }
  return;
}
