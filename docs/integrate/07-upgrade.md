# Upgrade

**Small hops. Read the changelog. Type the lists.**

## Versioning

The library follows [Semantic Versioning](https://semver.org): `major.minor.patch`.
What each number promises to a host:

| Bump                                     | Promise                                                                                 | Examples                                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **patch** (`0.39.1` → `0.39.2`)          | Nothing you wrote changes behaviour. Upgrade blind.                                     | a bug fix, a rendering fix, a dependency bump                                                                         |
| **minor** (`0.39.x` → `0.40.0`)          | Something new; everything old still works. Read the changelog for what you may now use. | a new framework, a new seam, a new flag key, a new command                                                            |
| **major** (`0.x` → `1.0`, `1.x` → `2.0`) | Something you wrote must change. The changelog says what and how.                       | a descriptor shape change, a seam signature change, a removed flag key, a stored-format change that needs a migration |

Until `1.0`, SemVer allows minors to break. **This library does not use that
allowance**: a `0.x` minor is treated as non-breaking, and a breaking change
bumps the major even in `0.x`. Earlier releases did not follow this strictly
(0.33 changed the descriptor shape in a minor); from 0.40 on they do.

The bump is decided by the changeset a contributor writes, not by the
release script: `yarn ci:version` reads the pending changesets and applies
the highest bump they declare. See
[../contribute/02-workflow.md](../contribute/02-workflow.md).

Every `@labre/*` package versions in lockstep (a fixed group in
`.changeset/config.json`), and every bundle carries the umbrella's version.
A framework bundle pins the exact core version it was built with. Bump every
`@formicoidea/*` range together.

Changelogs are per package in the repo (`packages/**/CHANGELOG.md`); the core
bundle's changelog aggregates them.

## Which range to declare

- `~0.39.0` (patch-only) if you upgrade by hand and want no surprise. The
  safe default while the library is `0.x`.
- `^0.39.0` once you trust the "minor never breaks" rule above and run the
  checklist below on every install.
- Never a bare `*` or `latest`: two bundles at different versions is the
  "two copies" incident in [01-install.md](01-install.md).

## What breaks between versions

Typical changes a host sees, from the Labre app's history:

| Kind                                | Example                                                                                | How to catch it                                                            |
| ----------------------------------- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| a descriptor changes shape          | 0.33: frameworks moved from `{ flag, viewExtension }` to `{ flag, extensions: [...] }` | compile error if you typed the map as `Record<FrameworkId, …>`             |
| a new framework appears             | 0.33: `c4`                                                                             | compile error on the same typed map; a missing button otherwise            |
| a key is added to `OPTIONAL_BLOCKS` | 0.3x: `edgeless-media`, `template`, `link`                                             | nothing to do if you iterate the exported list                             |
| a seam is added                     | pivot picker, catalogue panel                                                          | a button appears or disappears: check [04-host-seams.md](04-host-seams.md) |
| a peer's semantics change           | signals-core 1.14 `batch()`                                                            | pin the version the library tests with                                     |

Six weeks of library in one hop produced three compile breaks and one silent
behaviour change. Upgrade at every minor.

## 4.x → 5.0 (proxied images load with `crossorigin`)

No compile break, and stored documents are untouched. The major is for one
silent behaviour change on hosts that set their own image proxy (#844, port of
toeverything/AFFiNE#16009). What a host sees:

| Kind                | Change                                                                                                                                                                                                               | What to do                                                                                                                                                 |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a behaviour changes | a link-card image whose source goes through `ImageProxyService` (bookmark favicon and banner, GitHub / Loom / YouTube banners, YouTube creator, citation and footnote favicons) loads with `crossorigin="anonymous"` | your proxy answers with `Access-Control-Allow-Origin` for the app's origin, or those images no longer display. With `setImageProxyURL('')` nothing changes |
| a behaviour changes | `setImageProxyURL` called after the editor mounted re-renders the cards already drawn                                                                                                                                | nothing                                                                                                                                                    |
| an API is added     | `ImageProxyService.crossOriginOf(src)`: `'anonymous'` for a source served by the proxy, `undefined` otherwise                                                                                                        | nothing                                                                                                                                                    |

## 4.0 → the next release (a disposed store lets go)

No compile break for a host that uses the library's workspace classes (the
documented way, ADR 0004): `defaultStore` and `defaultStoreChanged` are new
required members of the `Doc` interface, a compile error only for a host
that implements `Doc` itself. Stored documents are untouched: a store's
release writes nothing to Yjs (ADR 0057, #746). What a host sees:

| Kind                | Change                                                                                                                                                                                                                                                                                                                  | What to do                                                                                                                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a behaviour changes | `store.dispose()` releases the store for good: it detaches everything it attached to the document and the awareness, and `doc.getStore()` builds a new, live store afterwards (it used to hand the same, deaf store back)                                                                                               | close a document you are done with by disposing of its store after its last editor unmounts ([02-mount.md](02-mount.md#closing-and-reopening-a-document)); keep it across remounts |
| a call now throws   | `load()` and every write through a disposed store throw a `BlockSuiteError` (`ModelCRUDError`); reads still answer                                                                                                                                                                                                      | do not keep a disposed store: get the document's store again with `doc.getStore()`, and subscribe to its slots again                                                               |
| a behaviour changes | `getStore({ readonly: false })` returns one store per document (it built a new one per call); `removeStore({ readonly: false })` forgets it                                                                                                                                                                             | nothing, unless you relied on getting a fresh store per call: dispose of it and ask again                                                                                          |
| a behaviour changes | `DocDisplayMetaService.iconMap` and `titleMap` keep their type and are deprecated: they stay empty (the service builds no store, so there is nothing to key them by)                                                                                                                                                    | read `icon(pageId)` / `title(pageId)`                                                                                                                                              |
| a behaviour changes | a reopened document starts with an empty undo history; this client's selection in it leaves the awareness                                                                                                                                                                                                               | nothing                                                                                                                                                                            |
| a behaviour changes | a gesture still waiting when the document is closed (an upload or a measure, a dialog, a link preview, a paste being prepared) resumes, finds the store released and writes nothing                                                                                                                                     | nothing; code of yours that writes after an `await` checks `store.disposed` first                                                                                                  |
| an API is added     | `store.disposed`; `doc.defaultStore` (never builds one) and `doc.defaultStoreChanged`; `followDefaultStore(doc, attach)` and `holdPreviewStore(doc, options)` in `@labre/affine-shared/utils`                                                                                                                           | follow another document's store with them instead of keeping it ([02-mount.md](02-mount.md#closing-and-reopening-a-document))                                                      |
| a behaviour changes | two stores on one document share one proxy per nested prop again, and each is notified of its changes (a preview store was not); `DocDisplayMetaService` no longer builds the store of every linked document it names                                                                                                   | nothing                                                                                                                                                                            |
| a behaviour changes | nothing of the library opens a closed document again: a linked-doc card reads it from its meta, then from its open store or a readonly store of its own (its `linkedDoc` is `undefined` while none is open); the data-view source lists the documents open; `docCRUD.get` answers the open store, else the readonly one | read another document's title or trash from `doc.meta`, not from a card's `linkedDoc`; to read another document once, use `storeToRead(doc)` from `@labre/affine-shared/utils`     |

## 4.0 → the next release (a source not open to the reader's page)

No compile break for a host that only answers the resolver. Stored documents
are untouched. What a host sees (ADR 0035, amendment of 2026-11-20, #693):

| Kind                       | Change                                                                                                                                                                                 | What to do                                                                                                                                                                                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a reason a host may send   | `resolveSource` may answer `{ unavailable: 'not-open' }`: "Source not open" under the title and the view bar, no row, never "Connect a source"                                         | send it only once you run the library version that ships it: an older library reads a reason it does not know as a missing source, which under `requireSource` draws "No source connected" with "Connect a source". Keep `'unshared'` until you bump |
| a value a host may read    | `sourceUnavailable$` also answers `'not-open'` and `'unknown'` (a reason this library does not know, drawn as the neutral "Source not found"), typed by `HostedSourceUnavailableState` | compile error only if you handle its values exhaustively: add the two members                                                                                                                                                                        |
| translation keys are added | `com.labre.database.source-not-open`, `com.labre.database.source-not-open.hint`; the English fallback names no role                                                                    | translate both (`yarn i18n:manifest`); your hint may say who may open the source (in Labre, an owner or a member of the workspace)                                                                                                                   |

## 3.5 → 4.0 (zod 4)

The library moves from zod 3 to zod `^4.6.6` (ADR 0052, GHSA-mrhx-c7xc-m3w5).
Stored documents are untouched: every document opens, renders and round-trips
as before, and nothing new is written. What a host sees:

| Kind                         | Change                                                                                                                                                                                                                  | What to do                                                                                                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| a peer moves a major         | every bundle depends on `zod ^4.6.6`; the zod types in the API are zod 4's: `CommandDescriptor.params`, `BlockSnapshotSchema` / `SliceSnapshotSchema` / `DocSnapshotSchema`, `InlineSpecs.schema`, `setAttributeSchema` | build every schema you hand the library with zod `^4.6.6` (`z.function({ input, output })`, `z.record(key, value)`), and dedupe to one zod 4 |
| a page policy reports `eval` | zod 4 probes `new Function` when it builds its first object schema, while the library's modules evaluate                                                                                                                | on a page whose policy has no `'unsafe-eval'`, call `config({ jitless: true })` from `zod` in a module imported before any library module    |
| nothing else                 | the agent manifest's parameter contracts, the style defaults, the inline attributes and database values read back are byte-identical (guarded)                                                                          | nothing                                                                                                                                      |

## 1.1 → 2.0 (the calendar view is removed)

One intended compile break, for a host that imported the calendar preset: it
is deleted, not deprecated (ADR 0035, amendment of 2026-10-29), and one for a
host that declared its own data-view filter. Stored documents are untouched.
What a host sees:

| Kind                                | Change                                                                                                                                                                                                                                                                                                                                                                                                                 | What to do                                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| exports are removed                 | `calendarViewMeta`, `calendarViewModel`, `CalendarSingleView`, `CalendarExternalSourceProvider` and the rest of `view-presets/calendar`; `viewPresets.calendarViewMeta`                                                                                                                                                                                                                                                | compile error if you imported one: drop the import (a calendar source you registered has nothing left to feed) |
| a behaviour changes                 | a stored `calendar` view draws as a table, tagged "Shown as a table", its settings read-only, its stored data untouched; "Duplicate as table" makes an editable copy                                                                                                                                                                                                                                                   | nothing; a smoke test that looked for `affine-data-view-calendar` looks for `dv-table-view-ui` instead         |
| a key is removed                    | `com.labre.data-view.view.default-name.calendar`                                                                                                                                                                                                                                                                                                                                                                       | drop it from your catalogue (`yarn i18n:manifest`)                                                             |
| translation keys are added          | about 130 `com.labre.data-view.*` and `com.labre.database.*` keys: the database chrome that was English in every host (filters and their operators, sorts, grouping, the footer statistics, property types, number formats, row, card and group menus, the slash entries' descriptions; #572). Some English changes with them: « Does not contain » (was « Does not contains »), « Insert left column », « Move left » | translate the delta (`yarn i18n:manifest`)                                                                     |
| a type a host may implement changes | `FilterConfig.shortString(wording, ...args)` takes the words first; `PropertyConfig.nameWording`, `StatisticsConfig.groupWording` / `menuWording` / `displayWording`, `FilterConfig.labelWording` are added (optional); `NumberCellFormat.labelWording` is required                                                                                                                                                    | compile error only if you declared your own filter or number format: add the argument or the wording           |
| a behaviour changes                 | « New » adds the row and puts its title in editing in every view instead of opening it; Enter in a database full page's title edits the first card's or row's title on a board, a gallery or a list                                                                                                                                                                                                                    | update a smoke test that expected the row page to open after « New »                                           |

## 0.58 → the next release (katex 0.18)

No compile break. One peer moves from 0.16 to 0.18: the formula blocks render with
KaTeX 0.18, which prefixes its internal CSS classes.

| Kind                   | Change                                                                                                             | What to do                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| a peer moves a version | `katex` `^0.18.10` (was `^0.16.11`); `@types/katex` is no longer declared, katex ships its own types since 0.16.18 | bump `katex` to 0.18 or later together with the `@formicoidea/*` ranges, so `katex/dist/katex.min.css` matches the markup; drop `@types/katex` |

## 0.45 → 0.46

One intended compile break, for a host that registered the sidebar seam
inherited from AFFiNE: it is removed, not deprecated (a public export is not a
persisted identifier, ADR 0034 §2), and the fix is one rename. Every other type
a host implements or calls keeps its 0.45 shape. What a host sees:

| Kind                       | Change                                                                                                                                                                                                                                                                                                                                               | What to do                                                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| commands are added         | `canvas.frame.reorder { ids, before }` (`before: null` = the end), `owner: 'core'`, on the agent surface, exported with `frameCommands` and `reorderFramesParams`; `canvas.element.reorder` also accepts `ids` (`id` still works)                                                                                                                    | nothing if you list commands from `getRegisteredCommands`; a slide panel of your own reorders with it ([08-host-panels.md](08-host-panels.md))                          |
| exports are added          | `@labre/affine/host-panels`: the verbs a host's own panel calls, gathered from four packages, plus `frameList`, `selectModels` and `fitToModel`                                                                                                                                                                                                      | alias the subpath like `./commands`; import your panel's verbs from it rather than from a widget package                                                                |
| a seam is replaced         | `SidebarExtension` / `SidebarService` / `SidebarExtensionIdentifier` are removed; `OutlinePanelExtension({ open, close } \| null)` / `OutlinePanelProvider` replace them. Its only caller is the note toast's "View in TOC" link, now offered only when the seam answers (without it, the toast's body also drops its "Find it in the TOC" sentence) | compile error if you implemented the old seam: register `OutlinePanelExtension({ open: () => showOutline(), close })` instead. Nothing to do if you never registered it |
| a behaviour changes        | the frame panel's drag refuses a read-only document, draws its drop line under the last card for a drop at the end, and is one undo step (it writes through `canvas.frame.reorder`)                                                                                                                                                                  | nothing                                                                                                                                                                 |
| a behaviour changes        | the selection pane's drag moves every selected row of one stack together (a selection spanning several stacks is refused), and Escape during a drag cancels it: nothing is written and the pane stays open                                                                                                                                           | update a smoke test that pressed Escape to close the pane mid-drag                                                                                                      |
| translation keys are added | `com.labre.command.canvas.frame.reorder` and its `.description`; `com.labre.note.toast.removed-from-page.body-no-toc` and `com.labre.note.toast.added-to-page.body-no-toc`, the note toast bodies without the TOC sentence                                                                                                                           | translate the delta (`yarn i18n:manifest`)                                                                                                                              |

## 0.43 → 0.45 (0.44.0 was versioned but never published)

No compile break: every type a host implements or calls keeps its 0.43
shape. `ReadingProfile.frame.label` and `.none` are optional and, absent,
read the 0.43 wording (`READING_FRAME_DEFAULT_WORDING`);
`renderBoardSvg(std, board)` still returns a `BoardSvgExport`, and only the
new overload with options can return `null`. What a host sees:

| Kind                                   | Change                                                                                                                                                                                                                                                                                                                                                                                                         | What to do                                                                                                                                                                 |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a seam is added                        | `SelectionPaneExtension({ open, close })` / `SelectionPaneProvider`: the library draws its own selection pane, and a button opens it from the edgeless toolbar                                                                                                                                                                                                                                                 | nothing to keep the library's pane; your own pane, or `null` to remove it, per [04-host-seams.md](04-host-seams.md)                                                        |
| a setting is added                     | `edgelessShowGrid` in `GeneralSettingSchema`, through the existing `EditorSettingExtension`                                                                                                                                                                                                                                                                                                                    | optional: your default for the canvas grid. Absent means on; a viewer's toggle and a document's saved setting both win over it                                             |
| commands are added                     | `canvas.selectionPane.toggle`; `canvas.element.reorder` / `.lock` / `.unlock`; `canvas.group.rename`, `canvas.frame.rename`; `canvas.layer.create` / `.rename` / `.reorder` / `.moveElements` / `.delete`; `canvas.visibility.hideLocal` / `.hideForEveryone` / `.showAll`; `canvas.grid.toggle` / `.saveForEveryone` — all `owner: 'core'`, run through `runCommand`                                          | nothing if you list commands from `getRegisteredCommands`; a host pane drives layers and visibility with them and reads `selectionPaneTree(std)`                           |
| stored fields are added                | `layers`, `showGrid` on the surface; `layer`, `hiddenForEveryone` on elements and gfx blocks; `textDecoration` on canvas text; an `overline` inline attribute                                                                                                                                                                                                                                                  | nothing to migrate; read what a 0.43 client does with them in [05-persistence-and-sync.md](05-persistence-and-sync.md#fields-that-appeared-in-044)                         |
| telemetry events are added             | four new keys in `TelemetryEventMap`: `SelectionPaneOpened`, `CanvasVisibilityChanged`, `CanvasLayerChanged`, `CanvasGridToggled` (ids and counts only)                                                                                                                                                                                                                                                        | nothing for an adapter that forwards `track(event, props)`; a host typing an exhaustive `Record<keyof TelemetryEventMap, …>` adds the four keys (telemetry service README) |
| a behaviour changes                    | a framework board is no longer lowered under what it covers when the user MOVES it; it still is when it is placed (ADR 0033)                                                                                                                                                                                                                                                                                   | nothing; existing documents paint as before                                                                                                                                |
| a behaviour changes                    | an alt-drag clone is ONE undo step: the first undo removes the copy (it used to only move it back onto its source)                                                                                                                                                                                                                                                                                             | update a smoke test that counted two undos                                                                                                                                 |
| a behaviour changes                    | "Export SVG" asks what to include from a board's "⋮" (palette, catalogue, shortcut and agent paths still export everything), marks every element with `data-labre-*` attributes (ids and vocabulary only, never text) and the root with `data-labre-svg="1"`, writes static SVG 1.1 paints (`rgb()` plus `*-opacity`, `none` for transparent), and draws edgeless text blocks at their real place in the stack | nothing; a consumer of the file sees the attributes and the paints                                                                                                         |
| a behaviour changes                    | Callout is offered by default, in the slash menu and in "Turn into"; `{ callout: false }` removes both. `FeatureFlagService`'s `enable_callout` is deprecated and no longer read ([03-flags.md](03-flags.md))                                                                                                                                                                                                  | drop any `enable_callout` you set; to hide Callout, `{ callout: false }`                                                                                                   |
| a behaviour changes                    | when a host's `EdgelessClipboardConfig.createBlock` pastes a canvas block, the `index` it wrote is replaced by the paste's planned index, and the snapshot's `layer` / `hiddenForEveryone` are restored after it ([05-persistence-and-sync.md](05-persistence-and-sync.md#a-host-block-on-the-clipboard))                                                                                                      | nothing; do not rely on the index your config writes                                                                                                                       |
| a behaviour changes                    | a new BPMN event, gateway, data object or data store carries its name as a separate text grouped under the symbol, seeded with its type's name; activities are created at 180×108. Documents drawn before keep their inner text, unmigrated (R38, ADR 0029)                                                                                                                                                    | nothing; translate the new `com.labre.bpmn.seed.<kind>` keys                                                                                                               |
| a bundle declares a dependency         | `@formicoidea/labre-ddd-shared` now declares `yjs`, which it imports at run time (it relied on hoisting)                                                                                                                                                                                                                                                                                                       | nothing                                                                                                                                                                    |
| wordings gain fallbacks                | ten Wardley roles and three EDGY board roles that had a key and no English fallback now carry one, so a missing translation no longer shows a raw `com.labre.*` key                                                                                                                                                                                                                                            | nothing                                                                                                                                                                    |
| translation keys are added and retired | new keys for the selection pane, layers, the `canvas.*` commands, the SVG export options, the reading panel's zones and lanes, overline; `com.labre.commands.wardley.importSvg.description` is retired for `…importSvg.recognised.description` (the old French said the opposite of the new behaviour); the never-read `com.labre.note.display-mode.tooltip` is removed and may leave your catalogue           | diff the key manifests of the two versions (`yarn i18n:manifest <version>.csv`, [05-release.md](../contribute/05-release.md)) and translate the delta                      |

## Write the host so a change is a compile error

```ts
import type { FrameworkId } from '@labre/affine/std';
import { FRAMEWORK_DESCRIPTORS } from '@labre/affine/frameworks';

const BUNDLES: Record<FrameworkId, FrameworkBundle> = {
  wardley: wardleyFramework,
  edgy: edgyFramework,
  // a framework the library gains and you forgot here fails to compile
};

// order comes from the library, never restated
const FRAMEWORKS = FRAMEWORK_DESCRIPTORS.map(d => BUNDLES[d.id]);
```

## Checklist per upgrade

1. Bump every `@formicoidea/*` range to the same version.
2. Reinstall with a lockfile check that no second copy appeared.
3. Typecheck. Fix the compile errors first; they are the intended ones.
4. Run your editor smoke tests: mount, type, draw, switch mode, reload.
5. Diff [04-host-seams.md](04-host-seams.md) against your registrations.
6. Read the flag list: a new key defaults to enabled.

## Requests to the library

Open an issue on the library repository. If issues are disabled there, the
Labre app tracks pending requests in its own `docs/adr/0002`; the library
maintainers read it.

Next: [08-host-panels.md](08-host-panels.md).
