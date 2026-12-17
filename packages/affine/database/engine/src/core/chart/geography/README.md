# Offline world geography

## World backdrop

The map uses the 1:110m land polygons and major islands from [Natural Earth](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). Natural Earth declares its maps [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The name exposed by `CHART_MAP_CREDIT` is the supplier's name. The host can translate the surrounding attribution.

The source is [ne_110m_land.geojson, Natural Earth repository tag v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson). Its SHA-256 digest is `9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9`. The tag identifies the repository snapshot. Natural Earth's land download page identifies the land layer as version 4.0.0.

### Scope and conversion

This is a low-resolution reference coastline for points, unsuitable for administrative boundaries, street navigation or precision surveys. The coordinate order is WGS 84 longitude and latitude in decimal degrees, matching the chart points. No geocoder, tile host, map API or external service is involved.

To reproduce `land.ts`, read the source as UTF-8 JSON. Keep the 127 Polygon coordinate arrays in source order. Remove adjacent repeated positions within each ring. Reverse each ring to match the GeoJSON right-hand rule, exterior counterclockwise and interior clockwise. Keep every other position and the original precision, including the interior ring. Encode each polygon with `JSON.stringify` on its own line inside a JSON array. The resulting 5,140 positions are a plain string in the dynamic module so TypeScript can emit it with the other modules without a JSON loader.

### Loading

Use a dynamic import of `./geography/index.js` from the chart directory on the first map request. This module has no export from the common chart entry. Register a fresh `chartWorldMap()` under `CHART_MAP_NAME`. The generated feature keys are internal and carry no user metadata. Preserve the full extent from −180 to 180 degrees longitude and −90 to 90 latitude, including open water, independently of the land bounds. Point overlays remain local. The runtime import uses the application's own chunk, so an offline web host must also retain the chunk in its offline assets.

## Administrative atlas

The optional atlas uses the [countries](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_admin_0_countries.geojson) and [states and provinces](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_admin_1_states_provinces.geojson) at 1:10 million from the same Natural Earth repository tag. Both datasets are [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The tag pins the source snapshot. It does not imply the same version for each individual layer.

The atlas follows Natural Earth's [de facto boundaries and regional coverage](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/). The source is a generalized reference map. Administrative units can change, and the simplified boundaries can misclassify coastal points and points close to borders. The atlas is unsuitable for legal or survey use.

### Hierarchy and identifiers

- Seven continents group 258 countries, territories and other admin-0 features. A country has one parent, so all of France, including its overseas regions, belongs to Europe for aggregation. Natural Earth's open-ocean category uses its UN region, with South Georgia assigned to South America and Clipperton to North America.
- Country ids use `ISO_A3` where present and Natural Earth's `ADM0_A3` otherwise. Subdivision ids use unique ISO-style source codes where available and `adm1_code` otherwise. The ids identify shapes in this snapshot. Some represent territories without an ISO code.
- The 4,596 source records yield 4,466 named subdivisions. The French departments dissolve into [18 regions](https://www.insee.fr/fr/metadonnees/definition/c1696) using `region_cod`. Reykjavík joins the Capital Region, giving Iceland eight regions. Elsewhere the local unit follows the source layer and can be a state, province, district or other division. Records without names are omitted. Forty-six countries and territories have fewer than two named subdivisions and use their country id and geometry at regional level.
- Seventeen detached islands occur only in the subdivision layer after simplification. Their country and continent reuse the same outlines. A representative point lies inside the largest component of each zone. Europe's point is in central Europe so it does not coincide with Russia's.

### Loading and lookup

Menus can read `mapZones` from `atlas-zones.js` without loading geometry. Import `atlas.js` dynamically for the first administrative map or point lookup. An offline host must retain that chunk too. The atlas requires no runtime mapping dependency, external request or transmission of coordinates.

`locateZone([longitude, latitude], level)` checks the country first, using a local grid over each polygon's bounding box. A regional lookup indexes only that country's subdivisions. The even–odd test uses the same rings as the renderer, includes boundaries and respects holes. A shared edge belongs to the first matching id in sorted order. Invalid coordinates and open water return `undefined`. A point inside a country with no matching subdivision falls back to the country.

`zoneBounds(id)` returns one west, south, east, north box per component without decoding any arcs. `zoneFeatures(level, id?)` builds fresh GeoJSON using the zone id as `properties.name`. For example, `zoneFeatures('country', 'EU')` returns the European countries and `zoneFeatures('region', 'ISL')` returns the eight Icelandic regions. An unknown scope yields an empty collection. Omit the scope to request the entire level.

### Regeneration

Use an isolated directory outside the repository. Save the unmodified UTF-8 bytes from the [raw country file](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_0_countries.geojson) as `countries.json` and the [raw subdivision file](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_10m_admin_1_states_provinces.geojson) as `provinces.json`. The generator checks both SHA-256 digests before conversion.

Run this command inside the isolated directory with a repository-supported Node version.

```sh
npm install --ignore-scripts --save-exact mapshaper@0.8.23 polylabel@2.1.0 topojson-client@3.1.0 @turf/boolean-point-in-polygon@7.5.1 @turf/boolean-disjoint@7.5.1
```

From the repository root, pass the directory's absolute path to the generator and run the atlas checks.

```sh
node scripts/chart-atlas.mjs /absolute/path/to/data-directory
yarn test:unit chart-atlas.unit.spec.ts
```

The script writes `atlas-zones.ts` and `atlas-data.ts`. It builds a shared topology, simplifies arcs with Douglas–Peucker using a tolerance up to 1,400 metres that decreases with feature size, and rounds positions to 0.0001 degrees. Each line in `boundaries` contains one zone's component boxes and signed TopoJSON arc references. Each line in `arcs` stores a sequence of signed longitude and latitude deltas with five payload bits and one continuation bit per character. Keeping the two tables as strings lets TypeScript emit ordinary modules and lets the renderer expand only the requested shapes.
