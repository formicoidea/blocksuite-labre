# Time series in an ordinary source

This module contains pure calculations and immutable transitions for a host.
It defines no stored Yjs property. Keep working state inside the authorized
host. Never send a `TimeSeries` to a reader or include it in telemetry. It
contains full period membership, observations, correction authors and replay
intents. For a database-backed source, the host enforces the same transaction
and authorization boundaries at the database, before returning projections.

## Host contract

- Resolve read access to the source before providing periods, labels or
  schema. Take a complete, unfiltered source for mutations. The host resolves
  current row and cell access on every read, validates each value against the
  actual property implementation and supplies trusted writer identity and
  correction time. `canWrite()` authorizes administration of a source.
  `canWrite(rowId)` and `canWrite(rowId, propertyId)` are both required for
  changing a cell. In an editor the host must also check read-only mode.
- `createTimeSeries(source, configuration, writer)` expects revision zero.
  The first period captures current temporal values by property id. Every
  period records membership once. Adding one never copies a measurement.
  The current names, links and common values come from the source via
  `projectSeriesPeriod`. A row absent at the time remains absent.
- `previewTimeSeries` reports visible scope before confirmation. Cancelling
  requires no transition. `addSeriesPeriod` accepts an optional one-off
  position and label, an opaque candidate id and a request id. Omit the
  position to step from the latest chronological period. Supply the trusted
  current epoch in milliseconds for “now” on an absolute axis.
- Use one stable request id per intention and one expected revision per
  mutation. Atomically compare the committed revision with the input revision
  before saving the returned state. On a race, reload and repeat the original
  command with its original expected revision. Replays and concurrent adds
  at the same position return the existing period. A conflicting correction
  raises `revision-conflict`. Keep request receipts for retries and never log
  their contents. An immutable transition alone cannot serialize two servers.
- `correctSeriesCell` updates one observation and records the last actor and
  time per cell. Null clears a value. `changeSeriesTracking` attaches a new
  temporal column to one chosen period. If that would lose a row's value,
  choose a period containing that row instead. `seriesSchemaChanges` reports
  units, types and removed columns. Block destructive schema changes at the
  host. Pausing via `setSeriesEnabled` retains all periods for reactivation.
  Unknown versions are read-only to this implementation.
- `listSeriesPeriods` and `selectSeriesPeriod` return metadata only. Store
  selection and comparison per viewer and view. Read-only viewers may
  compare. `readSeriesPeriod` returns the temporal part of authorized rows.
  A chart iterating an enabled version-one series can call
  `readSeriesSnapshot` on each period directly. Recompute on correction,
  membership, schema or rights changes. Do not retain earlier projections
  after revocation.

## Time and calculations

Positions are integer milliseconds, absolute or relative. Relative starts
at zero and accepts fixed intervals. Calendar arithmetic uses the source
zone, clamps month ends, moves through a DST gap by its duration and chooses
the earlier instant at an overlap. Calendar weeks start on Monday. Fixed
hours always represent elapsed time. An exception never changes the default.

`readSeriesCell` distinguishes unavailable, absent, empty and measured.
`seriesPoints` preserves positions with a null gap for missing measurements.
`seriesCompleteness` counts only currently readable cells. `seriesMetrics`
looks back a number of periods, averages measured values and returns both
measured and expected counts. An immediate missing neighbour breaks a
variation. Relative change is a ratio and has no value on a zero base.
Cumulative totals require an explicit flow. A missing flow has a gap and
does not reset previously observed amounts.
