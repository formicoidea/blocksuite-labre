# Charts on an authorized view

Call `calculateChart(view, query, readings?)` inside a computed signal. The active view, database and source must still match. This entry shares the reference check, hidden filter and search dependency checks, hydration contract and numeric reduction with `calculateView`. A missing page, a frozen view, duplicate row ids, a stale source or a lost grant never yields an old value or contributor list. The view owner must revalidate access in its backing source.

A non-editor consumer can call `calculateChartRows(rows, query, readings?)` on an authorized, already filtered membership. Supply the entire readable source, resolved by the host, with its typed scalar projections, or a status such as `incomplete`. A list of only the displayed rows is never a complete result. `ChartRows.status` must include the availability of the measure and all filter, search and grouping inputs. A formula or rollup is usable only with a complete compatible scalar for this reader.

## Configuration and display

`parseChartQuery(unknown)` returns a fresh version 1 configuration containing only recognized intent fields. Persist only this object, never the result, metadata, observations, chart engine options or tooltip content. Do not rewrite an unknown or invalid original configuration. Use the same `ChartResult.points` for the plot and accessible table. Releasing a renderer also releases its previous table, tooltip and contributors. Resolve palette keys against the host's supported palette and render all labels as text.

- A number gives one point, even when the status is `empty`. Count is zero on no rows. Numeric measures ignore blank cells, preserve zero and return null when no measurement exists. `missing` gives the number of unmeasured participating rows. Show partial coverage explicitly. It differs from an incompletely loaded source, for which no point exists.
- Bars and rings group exclusively by a tag id or boolean. Resolve the labels of booleans and the null category in the reader's language. Numeric sort keeps absent values last. A ring with a negative slice or non-positive total requests reconfiguration to bars. When a host sets `maxGroups`, exceeding it requests a coarser grouping and never truncates the result.
- A date axis buckets by local day, ISO Monday week or month in the specified zone. A readings axis takes real positions in milliseconds. Use numeric distances and leave nulls as breaks. A threshold belongs to a bar or line's numeric axis, never to the measure.
- A map requires two distinct numeric columns with named roles. Map points have `coordinates` in longitude, latitude order. The first invalid component gives one reason per excluded row. An empty plot can still have exclusions. See [the offline backdrop](geography/README.md).
- Resolve `ChartPoint.key` through `resolveChartPoint` on activation with the current view and query. Open only its current `rowIds` with `readingId` when present. The list includes group members with empty measurements so they can be filled from the table. The host checks access once more when opening the destination. Never navigate by a plotted index or assume the first contributor represents the group.

## Temporal integration

For a source configured with P2 use `chartReadingsFor(state, reader)` inside the calculation and again at activation. Its source revision and axis travel with the result. Membership belongs to a reading. A blank member yields null and a row outside the reading yields undefined. A denied cell invalidates the historical result. No value is taken from the present-day cell. Project only reader-authorized data outside the authoritative host. The private state, receipts and edits are never a renderer payload.
