# Offline world backdrop

The map uses the 1:110m land polygons and major islands from [Natural Earth](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). Natural Earth declares its maps [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The name exposed by `CHART_MAP_CREDIT` is the supplier's name. The host can translate the surrounding attribution.

The source is [ne_110m_land.geojson, Natural Earth repository tag v5.1.2](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson). Its SHA-256 digest is `9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9`. The tag identifies the repository snapshot. Natural Earth's land download page identifies the land layer as version 4.0.0.

## Scope and conversion

This is a low-resolution reference coastline for points, unsuitable for administrative boundaries, street navigation or precision surveys. The coordinate order is WGS 84 longitude and latitude in decimal degrees, matching the chart points. No geocoder, tile host, map API or external service is involved.

To reproduce `land.ts`, read the source as UTF-8 JSON. Keep the 127 Polygon coordinate arrays in source order. Remove adjacent repeated positions within each ring. Reverse each ring to match the GeoJSON right-hand rule, exterior counterclockwise and interior clockwise. Keep every other position and the original precision, including the interior ring. Encode each polygon with `JSON.stringify` on its own line inside a JSON array. The resulting 5,140 positions are a plain string in the dynamic module so TypeScript can emit it with the other modules without a JSON loader.

## Loading

Use a dynamic import of `./geography/index.js` from the chart directory on the first map request. This module has no export from the common chart entry. Register a fresh `chartWorldMap()` under `CHART_MAP_NAME`. The generated feature keys are internal and carry no user metadata. Preserve the full extent from −180 to 180 degrees longitude and −90 to 90 latitude, including open water, independently of the land bounds. Point overlays remain local. The runtime import uses the application's own chunk, so an offline web host must also retain the chunk in its offline assets.
