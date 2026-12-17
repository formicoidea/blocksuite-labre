# Formula engine

The public entry exports pure synchronous functions. The editor, column adapter, REST and MCP consumers must use the same schema and current reader projection. No formula can evaluate JavaScript, resolve an arbitrary object key, make a request or read a hidden person from a directory.

1. Compile with `compileFormula(expression, properties, propertyId)`. Always pass the destination id when saving. The compiler resolves each literal `prop("Label")` against the supplied property list, including related properties, and persists `propId("id")`. Duplicate labels require explicit ids. The host supplies only ids in scope. It must ensure related property ids are globally unambiguous in that scope. Compilation checks the graph of definitions, including indirect cycles, using the canonical expressions and ignoring untrusted dependency metadata.
2. Keep the definition object, not the evaluated value. `formatFormula(definition, properties)` rebuilds editable source with current labels when unambiguous. Syntax and runtime offsets are half-open UTF-16 ranges in the input being processed, respectively editable or canonical text.
3. Call `evaluateFormula(definition, context)` whenever the input row, referenced properties, schema, rights or clock change. `context.read(propertyId,rowId)` must return only the authorized JSON values specified in `types.ts`. Undefined means unavailable. Null means a readable empty cell. Never pass an unfiltered relation to the evaluator. Include `context.properties` to validate existence and compute formula dependencies. Process dependent formulas on the same row. The host must authorize the target row itself before evaluating even a constant.
4. Only use a ready value in aggregates, propagating errors outside the numeric channel. Resolve nested page ids with the same reader and omit emails a reader cannot see. Share a snapshot of the clock for a whole calculation. Defaults are the epoch milliseconds at evaluation start, UTC and en-US.
5. Mark tracked numeric columns with `temporal: true`, ordinary columns with `temporal: false`, and supply `history(propertyId, rowId)` for the current reader. Its ordered observations end at the selected reading. A missing measurement is `null`. Denied, stale or incomplete history returns `undefined`. A chart evaluates each point at its own reading. Hosts that already expose virtual measurements can still use `formulaSeriesProperty` and `readFormulaSeriesMetric`.

### Reading functions

The seven Labre reading functions are listed separately in `FORMULA_SERIES_FUNCTIONS`. Use a direct numeric property such as `prop("Stock")` as the first argument. Method syntax works too. `formulaUsesSeries` detects direct calls in a compiled definition. Follow its dependencies for nested formulas. Acquire data only for the authorized source, row and revision.

- `previous(prop("Stock"))`, `change(prop("Stock"))` and `relativeChange(prop("Stock"))` use the immediately preceding reading. The last two require both observations. Relative change is a fraction and is empty when the denominator is zero.
- `movingAverage(prop("Stock"), 3)` uses up to three readings, including the selected one. With 40, 35 and a gap, the result is 37.5 and `coverage` reports two measurements out of three. Missing values never count as zero. `measuredCount` and `periodCount` take the same positive integer literal window and return the respective counts. An expression mixing different coverages omits the combined coverage.
- `cumulativeFlow(prop("Arrivals"))` sums measured flows since the first reading. A missing current observation yields an empty result. A stock is read directly at a given instant.

## Scope of compatibility

The syntax follows the 88 entries selected in the product specification, based on the [formula reference](https://www.notion.com/help/formula-syntax). It is not a general Notion runtime. Strings follow JSON escapes. Calls, chained calls, list literals, ternaries, comparison, boolean and numeric operators are supported. Type errors are runtime errors. No implicit access to page or person fields. Text styling is retained on a single decorated value. Concatenation and plain text transforms project to plain text. Optional email omission, null sums, retained timestamp precision, a bounded pattern grammar and raw format tokens outside the documented subset are Labre choices to review before declaring full parity.

Expressions are capped at 8,192 UTF-16 units, 2,048 tokens, 64 levels and 250,000 units of work per evaluation. Text is limited to 65,536 units and lists to 10,000 elements. Patterns allow literal characters, escaped character classes, anchors, dot, bracket classes and one simple repeated atom with `*`, `+` or `?`. Groups, alternation, counted quantifiers, backreferences and lookarounds are rejected. The maximum is 128 units per pattern and 4,096 per subject. Replacement text is literal. Date formatting implements `Y YY YYYY M MM MMM MMMM D DD H HH h hh mm ss A` and bracketed literals. Dates use ISO calendar dates with an optional time, fractional seconds up to milliseconds and a Z or signed offset. Month and year adjustments clamp to the final day. A gap advances the civil clock and an overlap selects the earlier instant.

## Executable matrix

See `src/__tests__/formula-matrix.unit.spec.ts`. Each family states the external dependencies for its cases. Expected strings starting with an exclamation mark denote an error code. The clock is fixed at 2026-12-31 23:59 UTC. The locale is en-US. Row r1 has a readable author Léa, a member without a visible email and a Tasks relation to page t1.

## Logic

Operators and local bindings are independent of any host. Unchosen branches are not evaluated.

| Signature                                      | Normal                           | Expected | Boundary                  | Expected              |
| ---------------------------------------------- | -------------------------------- | -------- | ------------------------- | --------------------- |
| `if(boolean, value, value) → value`            | `if(true, 36, 0)`                | `36`     | `if(false, 7/0, 0)`       | `0`                   |
| `ifs(boolean, value, …) → value`               | `ifs(false, 8, true, 4, 0)`      | `4`      | `ifs(false, 7)`           | `null`                |
| `empty(value) → boolean`                       | `empty([])`                      | `true`   | `empty(0)`                | `true`                |
| `equal(value, value) → boolean`                | `equal("é", "é")`                | `true`   | `equal(0, false)`         | `false`               |
| `unequal(value, value) → boolean`              | `unequal(2, 4)`                  | `true`   | `unequal([2], [2])`       | `false`               |
| `let(variable, value, expression) → value`     | `let(n, 12, 3*n)`                | `36`     | `let(n, 4, let(n, 0, n))` | `0`                   |
| `lets(variable, value, …, expression) → value` | `lets(n, 3, total, n*12, total)` | `36`     | `lets(n, 3, x, n/0, x)`   | `"!division-by-zero"` |

## Text

The host supplies the locale for number formatting. Link and style results are data, never HTML. URL schemes are restricted. See limits below for patterns.

| Signature                                         | Normal                               | Expected                                                    | Boundary                      | Expected             |
| ------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------- | ----------------------------- | -------------------- |
| `length(text \| list) → number`                   | `length([2,4,12])`                   | `3`                                                         | `length("🏠")`                | `1`                  |
| `substring(text, start, end?) → text`             | `substring("Équipe", 1, 4)`          | `"qui"`                                                     | `substring("Équipe", 9)`      | `""`                 |
| `contains(text, text) → boolean`                  | `contains("Bleu","le")`              | `true`                                                      | `contains("Bleu", "")`        | `true`               |
| `test(text, pattern) → boolean`                   | `test("A9", "\\d")`                  | `true`                                                      | `test("a","(")`               | `"!invalid-pattern"` |
| `match(text, pattern) → list`                     | `match("4s 23s", "\\d+")`            | `["4","23"]`                                                | `match("A","b")`              | `[]`                 |
| `replace(text, pattern, replacement) → text`      | `replace("a a","a","b")`             | `"b a"`                                                     | `replace("abc","z","b")`      | `"abc"`              |
| `replaceAll(text, pattern, replacement) → text`   | `replaceAll("a a","a","b")`          | `"b b"`                                                     | `replaceAll("a","a","")`      | `""`                 |
| `lower(text) → text`                              | `lower("ÉCOLE")`                     | `"école"`                                                   | `lower("")`                   | `""`                 |
| `upper(text) → text`                              | `upper("École")`                     | `"ÉCOLE"`                                                   | `upper("ß")`                  | `"SS"`               |
| `repeat(text, count) → text`                      | `repeat("ab",3)`                     | `"ababab"`                                                  | `repeat("ab",0)`              | `""`                 |
| `link(text, url) → text`                          | `link("Site","https://example.org")` | `{"kind":"text","text":"Site","url":"https://example.org"}` | `link("A","file:///tmp")`     | `"!invalid-link"`    |
| `style(text, style, …) → text`                    | `style("A","b","blue")`              | `{"kind":"text","text":"A","styles":["b","blue"]}`          | `style("A","unknown")`        | `"!invalid-style"`   |
| `unstyle(text, style?, …) → text`                 | `unstyle(style("A","b","i"),"b")`    | `{"kind":"text","text":"A","styles":["i"]}`                 | `unstyle("A")`                | `"A"`                |
| `format(value) → text`                            | `format(36)`                         | `"36"`                                                      | `format(null)`                | `""`                 |
| `formatNumber(number, format?, decimals?) → text` | `formatNumber(36,"usd",2)`           | `"$36.00"`                                                  | `formatNumber(0,"percent",0)` | `"0%"`               |
| `trim(text) → text`                               | `trim("  café   ")`                  | `"café"`                                                    | `trim("   ")`                 | `""`                 |

## Number

Finite numbers only. Aggregate functions skip null cells. No observation gives null, including for a sum. Invalid cells keep their errors.

| Signature                                              | Normal             | Expected            | Boundary          | Expected              |
| ------------------------------------------------------ | ------------------ | ------------------- | ----------------- | --------------------- |
| `add(number, number) → number`                         | `add(3,12)`        | `15`                | `add(-3,3)`       | `0`                   |
| `subtract(number, number) → number`                    | `subtract(12,3)`   | `9`                 | `subtract(0,3)`   | `-3`                  |
| `multiply(number, number) → number`                    | `multiply(3,12)`   | `36`                | `multiply(0,-3)`  | `0`                   |
| `mod(number, number) → number`                         | `mod(12,5)`        | `2`                 | `mod(1,0)`        | `"!division-by-zero"` |
| `pow(number, number) → number`                         | `pow(3,2)`         | `9`                 | `pow(2,-2)`       | `0.25`                |
| `divide(number, number) → number`                      | `divide(12,3)`     | `4`                 | `divide(0,0)`     | `"!division-by-zero"` |
| `min(number \| list, …) → number`                      | `min([2,4,12],1)`  | `1`                 | `min([])`         | `null`                |
| `max(number \| list, …) → number`                      | `max(2,4,12)`      | `12`                | `max([])`         | `null`                |
| `sum(number \| list, …) → number`                      | `sum([2,4],12)`    | `18`                | `sum([null])`     | `null`                |
| `median(number \| list, …) → number`                   | `median(2,4,12)`   | `4`                 | `median([2,4])`   | `3`                   |
| `mean(number \| list, …) → number`                     | `mean(2,4,12)`     | `6`                 | `mean([null,0])`  | `0`                   |
| `abs(number) → number`                                 | `abs(-3)`          | `3`                 | `abs(0)`          | `0`                   |
| `round(number, decimals?) → number`                    | `round(1.005,2)`   | `1.01`              | `round(174,-1)`   | `170`                 |
| `ceil(number) → number`                                | `ceil(1.2)`        | `2`                 | `ceil(-0.2)`      | `0`                   |
| `floor(number) → number`                               | `floor(1.8)`       | `1`                 | `floor(-0.2)`     | `-1`                  |
| `sqrt(number) → number`                                | `sqrt(36)`         | `6`                 | `sqrt(-1)`        | `"!invalid-number"`   |
| `cbrt(number) → number`                                | `cbrt(8)`          | `2`                 | `cbrt(-8)`        | `-2`                  |
| `exp(number) → number`                                 | `exp(0)`           | `1`                 | `exp(1000)`       | `"!invalid-number"`   |
| `ln(number) → number`                                  | `ln(e())`          | `1`                 | `ln(0)`           | `"!invalid-number"`   |
| `log10(number) → number`                               | `log10(1000)`      | `3`                 | `log10(-1)`       | `"!invalid-number"`   |
| `log2(number) → number`                                | `log2(8)`          | `3`                 | `log2(0)`         | `"!invalid-number"`   |
| `sign(number) → number`                                | `sign(-3)`         | `-1`                | `sign(0)`         | `0`                   |
| `pi() → number`                                        | `pi()`             | `3.141592653589793` | `pi(1)`           | `"!arity"`            |
| `e() → number`                                         | `e()`              | `2.718281828459045` | `e(1)`            | `"!arity"`            |
| `toNumber(number \| date \| boolean \| text) → number` | `toNumber("-3.5")` | `-3.5`              | `toNumber("abc")` | `"!invalid-number"`   |

## Date

The host supplies now, locale and IANA zone. Calendar arithmetic uses the same civil time and daylight saving conventions as series.

| Signature                                 | Normal                                              | Expected                                                    | Boundary                                                  | Expected                     |
| ----------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------- | ---------------------------- |
| `now() → date`                            | `timestamp(now())`                                  | `1798761540000`                                             | `now(1)`                                                  | `"!arity"`                   |
| `today() → date`                          | `timestamp(today())`                                | `1798675200000`                                             | `hour(today())`                                           | `0`                          |
| `minute(date) → number`                   | `minute(now())`                                     | `59`                                                        | `minute(today())`                                         | `0`                          |
| `hour(date) → number`                     | `hour(now())`                                       | `23`                                                        | `hour(fromTimestamp(0))`                                  | `0`                          |
| `day(date) → number`                      | `day(now())`                                        | `4`                                                         | `day(parseDate("2026-12-27"))`                            | `7`                          |
| `date(date) → number`                     | `date(now())`                                       | `31`                                                        | `date(parseDate("2028-02-29"))`                           | `29`                         |
| `week(date) → number`                     | `week(parseDate("2026-04-06"))`                     | `15`                                                        | `week(parseDate("2027-01-01"))`                           | `53`                         |
| `month(date) → number`                    | `month(now())`                                      | `12`                                                        | `month(parseDate("2026-01-01"))`                          | `1`                          |
| `year(date) → number`                     | `year(now())`                                       | `2026`                                                      | `year(fromTimestamp(-1))`                                 | `1969`                       |
| `dateAdd(date, number, unit) → date`      | `dateAdd(parseDate("2026-01-01"),1,"weeks").date()` | `8`                                                         | `dateAdd(parseDate("2028-02-28"),1,"days").date()`        | `29`                         |
| `dateSubtract(date, number, unit) → date` | `dateSubtract(now(),3,"hours").hour()`              | `20`                                                        | `dateSubtract(parseDate("2028-03-31"),1,"months").date()` | `29`                         |
| `dateBetween(date, date, unit) → number`  | `dateBetween(now(),today(),"hours")`                | `23`                                                        | `dateBetween(today(),now(),"minutes")`                    | `-1439`                      |
| `dateRange(date, date) → date`            | `dateRange(today(),now())`                          | `{"kind":"date","start":1798675200000,"end":1798761540000}` | `dateRange(now(),today())`                                | `"!invalid-date"`            |
| `dateStart(date) → date`                  | `dateStart(dateRange(today(),now())).hour()`        | `0`                                                         | `dateStart(now()).hour()`                                 | `23`                         |
| `dateEnd(date) → date`                    | `dateEnd(dateRange(today(),now())).hour()`          | `23`                                                        | `dateEnd(today()).hour()`                                 | `0`                          |
| `timestamp(date) → number`                | `timestamp(now())`                                  | `1798761540000`                                             | `timestamp(fromTimestamp(0))`                             | `0`                          |
| `fromTimestamp(number) → date`            | `fromTimestamp(1000)`                               | `{"kind":"date","start":1000}`                              | `fromTimestamp(-1)`                                       | `{"kind":"date","start":-1}` |
| `formatDate(date, format) → text`         | `formatDate(now(),"DD/MM/YYYY HH:mm")`              | `"31/12/2026 23:59"`                                        | `formatDate(today(),"")`                                  | `""`                         |
| `parseDate(text) → date`                  | `parseDate("1970-01-01T01:00+01:00")`               | `{"kind":"date","start":0}`                                 | `parseDate("2026-02-29")`                                 | `"!invalid-date"`            |

## Identity

The host supplies the reader's projected people and pages. An omitted email is null. The row id is the one evaluated.

| Signature              | Normal                      | Expected                | Boundary                | Expected  |
| ---------------------- | --------------------------- | ----------------------- | ----------------------- | --------- |
| `name(person) → text`  | `name(prop("Author"))`      | `"Léa"`                 | `name(null)`            | `"!type"` |
| `email(person) → text` | `email(prop("Author"))`     | `"lea@example.invalid"` | `email(prop("Member"))` | `null`    |
| `id(page?) → text`     | `id(prop("Tasks").first())` | `"t1"`                  | `id()`                  | `"r1"`    |

## List

The host removes unreadable rows before supplying a relation. Current item and index are scoped to one callback. A related property is read by stable id in the target row.

| Signature                             | Normal                       | Expected    | Boundary                   | Expected    |
| ------------------------------------- | ---------------------------- | ----------- | -------------------------- | ----------- |
| `at(list, index) → value`             | `at([2,4,12],1)`             | `4`         | `at([],0)`                 | `null`      |
| `first(list) → value`                 | `first([2,4])`               | `2`         | `first([])`                | `null`      |
| `last(list) → value`                  | `last([2,4])`                | `4`         | `last([])`                 | `null`      |
| `slice(list, start, end?) → list`     | `slice([2,4,12],1,2)`        | `[4]`       | `slice([],1)`              | `[]`        |
| `concat(list, …) → list`              | `concat([2],[4,12])`         | `[2,4,12]`  | `concat([],[])`            | `[]`        |
| `sort(list, key?) → list`             | `sort([12,4,2])`             | `[2,4,12]`  | `sort([2,4,12],-current)`  | `[12,4,2]`  |
| `reverse(list) → list`                | `reverse([2,4])`             | `[4,2]`     | `reverse([])`              | `[]`        |
| `join(list, separator) → text`        | `join([2,4],"/")`            | `"2/4"`     | `join([], "/")`            | `""`        |
| `split(text, separator) → list`       | `split("a-b","-")`           | `["a","b"]` | `split("a","-")`           | `["a"]`     |
| `unique(list) → list`                 | `unique([2,4,2])`            | `[2,4]`     | `unique([0,false,0])`      | `[0,false]` |
| `includes(list, value) → boolean`     | `includes([2,4],2)`          | `true`      | `includes([],0)`           | `false`     |
| `find(list, predicate) → value`       | `find([2,4],current>2)`      | `4`         | `find([2],current>2)`      | `null`      |
| `findIndex(list, predicate) → number` | `findIndex([2,4],current>2)` | `1`         | `findIndex([2],current>2)` | `-1`        |
| `filter(list, predicate) → list`      | `filter([2,4],current>2)`    | `[4]`       | `filter([],false)`         | `[]`        |
| `some(list, predicate) → boolean`     | `some([2,4],current>2)`      | `true`      | `some([],true)`            | `false`     |
| `every(list, predicate) → boolean`    | `every([2,4],current>2)`     | `false`     | `every([],false)`          | `true`      |
| `map(list, expression) → list`        | `map([2,4],current+index)`   | `[2,5]`     | `map([],current)`          | `[]`        |
| `flat(list) → list`                   | `flat([[2,4],[12]])`         | `[2,4,12]`  | `flat([[],[[]]])`          | `[[]]`      |
