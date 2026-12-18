/**
 * Rebuild the offline chart atlas from the two pinned Natural Earth files.
 * Run only when updating geography data. See geography/README.md for the
 * isolated tool directory and source URLs. Nothing here runs in the editor.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const directory = process.argv[2];
assert(directory, 'Pass the directory containing the source data and tools');
const require = createRequire(resolve(directory, 'package.json'));
const mapshaper = require('mapshaper');
const { default: polylabel } = require('polylabel');
const { feature } = require('topojson-client');
const { default: contains } = require('@turf/boolean-point-in-polygon');
const { default: disjoint } = require('@turf/boolean-disjoint');
const target = new URL(
  '../packages/affine/database/engine/src/core/chart/geography/',
  import.meta.url
);

function source(filename, sha256) {
  const bytes = readFileSync(resolve(directory, filename));
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256);
  return JSON.parse(bytes).features;
}

const countries = source(
  'countries.json',
  '239eec57ac17f100a11e2536cffc56752c318b50ae765b0918ff7aab4ce8f255'
);
const provinces = source(
  'provinces.json',
  '22d0e3ad85eb3e27f17cabf8ba2d50e554fbc27a87796ff891d958185da62fb5'
);

const labels = new Map();
const continents = [
  ['AF', 'Africa', 'Afrique'],
  ['AN', 'Antarctica', 'Antarctique'],
  ['AS', 'Asia', 'Asie'],
  ['EU', 'Europe', 'Europe'],
  ['NA', 'North America', 'Amérique du Nord'],
  ['OC', 'Oceania', 'Océanie'],
  ['SA', 'South America', 'Amérique du Sud'],
];
for (const [id, name, nameFr] of continents) {
  labels.set(id, { id, level: 'continent', name, nameFr });
}

const countryIds = new Map();
for (const country of countries) {
  const p = country.properties;
  // Some dependencies and disputed areas have no ISO code in Natural Earth.
  const id = p.ISO_A3 === '-99' ? p.ADM0_A3 : p.ISO_A3;
  const continent =
    p.CONTINENT === 'Seven seas (open ocean)' ? p.REGION_UN : p.CONTINENT;
  const parentId =
    continent === 'Americas'
      ? id === 'SGS'
        ? 'SA'
        : 'NA'
      : continents.find(([, name]) => name === continent)?.[0];
  assert(parentId && !labels.has(id));
  countryIds.set(p.ADM0_A3, id);
  labels.set(id, {
    id,
    level: 'country',
    parentId,
    name: p.NAME_EN,
    nameFr: p.NAME_FR,
  });
  country.properties = { id, continent: parentId };
}

const named = provinces.filter(({ properties: p }) => p.name_en || p.name);
const byCountry = Object.groupBy(named, ({ properties: p }) => p.adm0_a3);
const byCode = Object.groupBy(named, ({ properties: p }) => p.iso_3166_2);
const regions = named.filter(
  ({ properties: p }) => byCountry[p.adm0_a3].length > 1
);
for (const region of regions) {
  const p = region.properties;
  const parentId = countryIds.get(p.adm0_a3);
  assert(parentId);
  let name = (p.name_en || p.name).trim();
  let nameFr = (p.name_fr || name).trim();
  // ISO subdivision codes in this snapshot can be missing or ambiguous.
  const code = p.iso_3166_2;
  let id =
    /^[A-Z]{2}-[A-Z0-9]{1,3}$/.test(code) && byCode[code].length === 1
      ? code
      : p.adm1_code;
  if (parentId === 'FRA') {
    id = p.region_cod.trim();
    name = nameFr = p.region;
  }
  if (id === 'IS-0' || id === 'IS-1') {
    id = 'IS-1';
    name = 'Capital Region';
    nameFr = 'Höfuðborgarsvæðið';
  }
  if (id === 'US-DC') name = nameFr = 'Washington, D.C.';
  const label = { id, level: 'region', parentId, name, nameFr };
  if (labels.has(id)) assert.deepEqual(labels.get(id), label);
  labels.set(id, label);
  region.properties = { id };
}

// Build one topology so simplification never separates a shared edge.
// Smaller administrative units set a tighter error bound on their arcs.
const collection = features => ({ type: 'FeatureCollection', features });
const result = await mapshaper.applyCommands(
  [
    '-i countries.geojson regions.geojson combine-files',
    '-dissolve continent target=countries no-repair name=continents +',
    '-dissolve id target=regions no-repair name=regions',
    '-each id=continent target=continents',
    '-merge-layers force target=*',
    '-simplify dp variable interval="Math.min(1400,Math.sqrt($.area)/150)" keep-shapes',
    '-o atlas.topojson format=topojson no-quantization precision=0.0001',
  ].join(' '),
  {
    'countries.geojson': collection(countries),
    'regions.geojson': collection(regions),
  }
);

const topology = JSON.parse(result['atlas.topojson']);
const layer = Object.values(topology.objects)[0];
assert.equal(layer.geometries.length, labels.size);
const geometries = new Map(layer.geometries.map(g => [g.properties.id, g]));
assert.equal(geometries.size, labels.size);

// Quantisation occasionally collapses an edge. A single remaining position
// links both neighbouring arcs, and contributes no segment on its own.
topology.arcs = topology.arcs.map(arc =>
  arc.filter(([x, y], i) => !i || x !== arc[i - 1][0] || y !== arc[i - 1][1])
);

function area(ring) {
  let total = 0;
  for (let i = 1; i < ring.length; i++) {
    const [x, y] = ring[i - 1];
    const [u, v] = ring[i];
    total += x * v - y * u;
  }
  return total;
}

function polygons(geometry, field) {
  return geometry.type === 'Polygon' ? [geometry[field]] : geometry[field];
}

// A few isolated islands (including Alofi in Wallis and Futuna) occur only
// in the more detailed subdivision layer. Reuse those arcs up the hierarchy.
// Fail if an apparent missing island actually intersects a country.
const parents = new Map(
  countries.map(({ properties: { id } }) => [
    id,
    feature(topology, geometries.get(id)),
  ])
);
for (const zone of labels.values()) {
  if (zone.level !== 'region') continue;
  const geometry = geometries.get(zone.id);
  const parts = polygons(feature(topology, geometry).geometry, 'coordinates');
  for (const [i, coordinates] of parts.entries()) {
    const point = polylabel(coordinates, 0.00005);
    if (contains(point, parents.get(zone.parentId))) continue;
    assert(
      disjoint({ type: 'Polygon', coordinates }, parents.get(zone.parentId)),
      zone.id
    );
    assert(
      ![...parents.values()].some(parent => contains(point, parent)),
      zone.id
    );
    const island = polygons(geometry, 'arcs')[i];
    for (const id of [zone.parentId, labels.get(zone.parentId).parentId]) {
      const parent = geometries.get(id);
      parent.arcs = [...polygons(parent, 'arcs'), island];
      parent.type = 'MultiPolygon';
    }
  }
}

// Use the largest component for a label that stays on land, even with holes,
// detached territories and polygons on opposite sides of the antimeridian.
function description(zone) {
  const geometry = geometries.get(zone.id);
  const arcs = polygons(geometry, 'arcs');
  const coordinates = polygons(
    feature(topology, geometry).geometry,
    'coordinates'
  );
  let largest = 0;
  let main;
  const shapes = coordinates.map((polygon, i) => {
    const outer = polygon[0];
    const size = Math.abs(area(outer));
    if (size > largest) {
      largest = size;
      main = polygon;
    }
    let west = 180,
      south = 90,
      east = -180,
      north = -90;
    for (const [x, y] of outer) {
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    }
    const rings = polygon.map((ring, j) => {
      assert(ring.length >= 4 && area(ring) !== 0, zone.id);
      assert.deepEqual(ring[0], ring.at(-1), zone.id);
      const refs = arcs[i][j];
      // Right-hand rule for GeoJSON. A reversed TopoJSON arc uses its
      // ones' complement, including the arc at index zero.
      return area(ring) > 0 === (j === 0)
        ? refs
        : refs.toReversed().map(n => ~n);
    });
    return [west, south, east, north, rings];
  });
  const point = polylabel(main, 0.00005);
  assert(point.distance > 0, zone.id);
  // The assigned countries include all of Russia. Keep Europe's label
  // over central Europe instead of placing it directly on Russia's label.
  const center =
    zone.id === 'EU' ? [15, 50] : point.map(v => Number(v.toFixed(6)));
  return { zone, center, shapes };
}

const ranks = ['continent', 'country', 'region'];
const all = [...labels.values()]
  .sort(
    (a, b) =>
      ranks.indexOf(a.level) - ranks.indexOf(b.level) || (a.id < b.id ? -1 : 1)
  )
  .map(description);
const menu = all.filter(({ zone }) => zone.level !== 'region');
const divisions = all.filter(({ zone }) => zone.level === 'region');

// Polyline-style signed deltas, in 10^-4 degrees. A URL-safe alphabet needs
// no escaping in source and leaves newlines available for random access.
const alphabet =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function encode(value) {
  let n = (value << 1) ^ (value >> 31);
  let text = '';
  while (n >= 32) {
    text += alphabet[(n & 31) | 32];
    n >>>= 5;
  }
  return text + alphabet[n];
}
function pack(arc) {
  let prevX = 0,
    prevY = 0,
    text = '';
  for (const [x, y] of arc) {
    const u = Math.round(x * 10000),
      v = Math.round(y * 10000);
    text += encode(u - prevX) + encode(v - prevY);
    prevX = u;
    prevY = v;
  }
  return text;
}

function literal(text) {
  assert(!/[\\`]|\$\{/.test(text));
  return '`' + text + '`';
}
function json(rows) {
  return (
    'JSON.parse(' +
    literal('[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]') +
    ')'
  );
}
const generated =
  '// Natural Earth v5.1.2. Generated by scripts/chart-atlas.mjs. See README.md.\n';
writeFileSync(
  new URL('atlas-zones.ts', target),
  generated +
    `
export type MapZone = {
  id: string;
  level: 'continent' | 'country';
  parentId?: string;
  name: string;
  nameFr?: string;
};

export const mapZones: readonly MapZone[] = ${json(menu.map(({ zone }) => zone))};
`
);
writeFileSync(
  new URL('atlas-data.ts', target),
  generated +
    `
export const centers: [number, number][] = ${json(menu.map(({ center }) => center))};

export const regions: [string, string, string, string, [number, number]][] =
  ${json(divisions.map(({ zone: { id, parentId, name, nameFr }, center }) => [id, parentId, name, nameFr, center]))};

export const boundaries: string = ${literal(all.map(({ shapes }) => JSON.stringify(shapes)).join('\n'))};

export const arcs: string = ${literal(topology.arcs.map(pack).join('\n'))};
`
);
console.log(
  `${menu.length} menu entries, ${divisions.length} regions, ${topology.arcs.length} arcs`
);
