# Host panels

**Your panel, the editor's verbs — and your menu, the view's actions.**

A host that draws its own panel beside the editor — a slide list, an artefact
catalogue, a selection pane — calls the editor through one module,
`@labre/affine/host-panels` (alias it like `./commands`,
[01-install.md](01-install.md)). It holds plain functions over the editor's
`std` (`editor.std`): no class, no state, no Lit type in a signature, so a
panel drawn in React types its calls without Lit. The library's own panels
call the same functions, which is what keeps the two behaving the same
(ADR 0034).

Every write is a command run through `runCommand`. The read-only refusal, the
no-op check, the single undo step and the telemetry live in the command's
action, once: a host panel does not re-check `store.readonly`, and a refused
write writes nothing.

```ts
import { frameCommands, runCommand } from '@labre/affine/host-panels';

const reorder = frameCommands.find(c => c.id === 'canvas.frame.reorder')!;

// Move the dragged slides before `target`, or to the end with `null`.
runCommand(
  editor.std,
  reorder,
  // the invocation the library's own frame panel uses
  { surface: 'contextual-toolbar', source: 'toolbar:general' },
  { ids: dragged, before: target?.id ?? null }
);
```

## Gesture → call

| Gesture                        | Call                                                                                                        | Note                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| List a framework's artefacts   | `getCommandsForSurface(std, owner, 'catalogue')`, `getCommandIcon(std, command.iconKey)`                    | in the order the framework's senior menu shows them; flags are already applied (a gated framework lists nothing). The icon is the library's template: render it with Lit's `render`, or draw your own                                                                                                                                                                                                                                                                                                                                                            |
| Arm an artefact                | `armArtefact(gfx, owner, command)`, with `gfx = std.get(GfxControllerIdentifier)` (`@labre/affine/std/gfx`) | the ghost follows the next pointer move and the next click places it, as from the library's catalogue. Edgeless only                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Drop an artefact on the canvas | `placeArtefact(std, command, event)`                                                                        | from the `drop` of your own native drag, in client coordinates ([below](#two-editors-at-once)). One undo step, selected, telemetry once; returns the ids placed. `[]`, nothing written: no canvas in this editor, a read-only document, a point outside it, a command that is not an artefact (`kind: 'tool'`)                                                                                                                                                                                                                                                   |
| Run any command                | `runCommand(std, command, { surface, source }, params)`                                                     | telemetry and usage are recorded here, once; the command's own action refuses a read-only document. `getRegisteredCommands(std)` lists what this editor registered                                                                                                                                                                                                                                                                                                                                                                                               |
| Read the canvas stack          | `selectionPaneTree(std)`                                                                                    | a signal of `SelectionPaneNode` rows: the layers, top first, each holding its elements, top first; ids only. Read it inside an `effect` to follow it                                                                                                                                                                                                                                                                                                                                                                                                             |
| Reorder canvas elements        | `canvas.element.reorder` (`{ ids, above }`, or `{ id, above }`) from `getRegisteredCommands(std)`           | `above: null` = the bottom of the stack; a selection that spans several stacks is refused. The layer and visibility commands are `canvas.layer.*` and `canvas.visibility.*`                                                                                                                                                                                                                                                                                                                                                                                      |
| List the frames                | `frameList(std)`                                                                                            | presentation order, first slide first. Works in page mode too. A plain read, not a signal: to follow a reorder (yours, an undo, a peer's), subscribe to `std.store.slots.blockUpdated`, keep the events whose `flavour` is `affine:frame` (an `add`, a `delete`, or an `update` whose `props.key` is `presentationIndex`) and read `frameList(std)` again                                                                                                                                                                                                        |
| Reorder the frames             | `canvas.frame.reorder` (`{ ids, before }`), from `frameCommands`                                            | `before: null` = the end; the moved frames keep their relative order. Refused: a read-only document, an unknown id, a `before` among the moved frames. A no-op writes nothing; a move is one undo step. Validate first with `reorderFramesParams` if you need to                                                                                                                                                                                                                                                                                                 |
| Drag the frames to reorder     | `createPanelReorderDrag({ readonly, rows, bounds, onPickUp, dropAt, onMove, onDrop, onEnd, mask })`         | the library panels' one gesture (ADR 0034 §6): hand it each row's `pointerdown` (`press`), draw your ghost and drop line in `onMove`, run `canvas.frame.reorder` in `onDrop`. It refuses a read-only document at the press, cancels on Escape and `pointercancel`, and swallows the click after a release (`consumeSwallowedClick()` in your click handler). `dispose()` it with the panel                                                                                                                                                                       |
| Rename a frame                 | `canvas.frame.rename` (`{ id, title }`), from `selectionPaneCommands`                                       | commit once (Enter, blur), never per key: the command edits the stored title in place, refuses a read-only document, writes nothing for an empty or unchanged title, and is one undo step. From `selectionPaneCommands`, not the registry, for the reason below                                                                                                                                                                                                                                                                                                  |
| Show a frame's live preview    | `createFramePreview(std, frame, { width?, height?, fillScreen?, fluid? })`                                  | the card of the library's frame panel: a read-only mini editor clipped to the frame, repainted as its content changes — not a picture. `fluid: true` (0.57) is the panel's own card: the container's width, the frame's proportions (never taller than wide), following the container as it is resized; `width` and `height` are then ignored. Append the returned element (in React, through a ref); one mini editor per preview, so mount only the cards on screen. Defined by the frame panel's view extension: renders nothing where the `frame` flag is off |
| Select                         | `selectModels(std, ids)`                                                                                    | replaces the selection, nothing enters text editing. Edgeless only: switch mode first (see [Timing](#timing))                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Frame a model in the viewport  | `fitToModel(std, id, padding?)`                                                                             | smooth; `padding` is `[top, right, bottom, left]` in screen pixels and must include whatever of yours covers the canvas. Returns `false` for an unknown id. It never switches mode (see [Timing](#timing))                                                                                                                                                                                                                                                                                                                                                       |

Run `canvas.frame.reorder` and `canvas.frame.rename` with the descriptors
from `frameCommands` and `selectionPaneCommands`, not ones found in the
registry: the registry lists them in edgeless mode only, and a slide panel
stays open in page mode.

## Timing

`fitToModel` moves the viewport of the canvas that is mounted now. Right
after `std.get(DocModeProvider).setEditorMode('edgeless')` the edgeless root
has not mounted yet, and when it does it sets its own viewport (the stored
one, or a fit to the whole canvas) over yours. The library's frame panel
therefore never fits after a switch: in page mode it stores the target first,
then switches, and the edgeless root applies it when it mounts:

```ts
std.get(EditPropsStore).setStorage('viewport', {
  xywh: frame.xywh,
  referenceId: frame.id,
  padding,
});
std.get(DocModeProvider).setEditorMode('edgeless');
```

(`EditPropsStore` and `DocModeProvider` come from
`@labre/affine/shared/services`.) Already in edgeless, call `fitToModel`
directly. The frame panel's "Present" button, which has no such handoff,
waits 100 ms after the switch before it sets the tool.

**Padding is yours to count.** The viewport spans the editor's container. A
panel docked over it hides part of the canvas, so the side it covers goes in
`padding`: the playground, with two 320 px panels docked over the right
edge, fits with `[50, 700, 50, 50]`. A panel laid out beside the editor, which
shrinks the container instead, needs no more than a margin.

## Two editors at once

A host can mount a second editor beside the first, for instance a side panel
with a canvas, a base or the page already open. Every call above takes the
`std` it acts on: hand it the editor you mean, never "the current one".

**A drag from your catalogue.** The native drag is yours; the drop is one call.
The other editor must refuse it, or its page draws a drop line for a drag it
cannot take: answer `'refuse'` from the `PageDropExtension` you register on
_that_ editor ([04-host-seams.md](04-host-seams.md)). The browser then shows its no-drop cursor
(`dropEffect: 'none'`) and fires no `drop` there.

```ts
const ARTEFACT = 'application/x-my-artefact';

// The page's extensions: it takes no artefact.
PageDropExtension({
  verdict: ({ types }) => (types.includes(ARTEFACT) ? 'refuse' : 'ignore'),
  drop: () => null,
});

// The canvas in the panel.
canvas.std.host.addEventListener('drop', event => {
  if (!event.dataTransfer?.types.includes(ARTEFACT)) return;
  event.preventDefault();
  placeArtefact(canvas.std, draggedCommand, event);
});
```

The library's own drags (a shape, a mind map, a template) stay in their
editor: released outside it, or over another editor laid on top, they are
cancelled, with the no-drop cursor.

**The same document twice.** The document open full page can be open in the
panel too, as a page or as a canvas, both live and editable. Give the panel
**a store of its own on the same document**, and dispose it with the panel:

```ts
const store = doc.getStore({ id: 'side-panel' });
store.load();
// …mount the panel's editor on `store`; when the panel closes, unmount it,
// then:
store.dispose();
```

|                   | A store per editor (recommended)                                                                              | One store for both                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Edits             | shown in both at once                                                                                         | shown in both at once                                    |
| Selection         | each editor has its own                                                                                       | shared: a block selected in one is selected in the other |
| Undo              | each history records both editors. Edits less than half a second apart can form one step even across editors. | one history                                              |
| Read-only         | per store: set it on both                                                                                     | shared                                                   |
| Closing the panel | `store.dispose()`, the page is untouched                                                                      | never dispose: the page uses it                          |

When focus passes between editors, call `captureSync()` on both stores
before the next edit to keep the gestures in separate undo steps.
The keyboard, the slash menu and the toolbars follow the focused editor in
both cases. Never look a block up with `document.querySelector('[data-block-id=…]')`:
the id is there twice; start from the editor's `std.host`, or use
`std.view.getBlock(id)`. Guards: `same-document-twice.spec.ts`,
`place-artefact.spec.ts` (integration).

## This view: the view actions

What is proper to the view the editor shows — the canvas grid, its PNG and
PDF export, the presentation — is the editor's, but the menu it sits in is
yours (Labre: the "This view" section of the header ⋯). The library lists
those actions as data and runs them; it draws no menu (ADR 0034, amendment
of 2026-10-13).

```ts
import {
  getViewActions,
  runViewAction,
  type ViewAction,
} from '@labre/affine/host-panels';

const actions: ViewAction[] = getViewActions(editor.std, mode); // mode: 'page' | 'edgeless'
const { file } = await runViewAction(editor.std, action.id);
if (file) download(file.blob, file.filename); // yours: a link, a share sheet…
```

A `ViewAction` is `{ id, section, label, labelKey, labelParams?, iconKey?,
checked?, disabled }`:

| Field      | What it is                                                                                                                                                                                                                                                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`       | the command id, stable: key your own icons, test ids and placement on it                                                                                                                                                                                                               |
| `section`  | `'display'` (grid, special characters), `'text'` (remove invisible characters), `'export'` (every file the view can produce, [below](#exports-of-a-view)), `'present'`. Draw a separator between sections, or put one elsewhere (a header "Present" button). Open: a minor may add one |
| `label`    | resolved through your `TranslationExtension`, else English; `labelKey` is the `com.labre.*` key if you translate yourself, filled with `labelParams` when present (the framework exports)                                                                                              |
| `iconKey`  | `getCommandIcon(std, iconKey)` is the library's Lit icon; or map the key to your own set                                                                                                                                                                                               |
| `checked`  | present on a toggle only (the grid, the special characters): draw a check or a switch                                                                                                                                                                                                  |
| `disabled` | listed but refused now (saving the grid on a read-only document). An action that does not apply is not listed at all: "Save the grid for everyone" appears once the viewer toggled the grid, and leaves on save                                                                        |

What you get today, in order:

| Mode     | Actions                                                                                                                                                                                                                                                                                                                                        |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| edgeless | `canvas.grid.toggle`, `text.invisibles.toggle`, `text.invisibles.remove`, `canvas.grid.saveForEveryone` (after a toggle), `canvas.export.png`, `canvas.export.pdf`, `canvas.export.drawio`, `canvas.export.svg`, `canvas.export.<framework>.<format>` (one per framework format), `page.export.markdown`, `page.export.html`, `canvas.present` |
| page     | `text.invisibles.toggle`, `text.invisibles.remove`, `page.export.markdown`, `page.export.html`                                                                                                                                                                                                                                                 |

**Follow it.** The list reads signals (the grid, its source, the document's
read-only state): call `getViewActions` inside an `effect` (or a `computed`)
from `@preact/signals-core` and the check, the follow-up and the disabled
state follow — a toggle from the palette, a peer's save. Read it again after
a mode switch: the `std` is rebuilt. `mode` is the view you show; omitted,
`DocModeProvider.getEditorMode()` answers, and where it answers `null` (the
library default) registration decides — the canvas actions are registered on
the edgeless scope only.

**Run it.** `runViewAction` runs the command through `runCommand`'s
bottleneck (usage, and telemetry where the command declares it, recorded
once) and **waits**: it resolves when the work is done and **rejects** when
it fails — show a spinner on the entry, a notice on failure. An export
resolves with `file` (a `Blob` and a sanitised file name) and downloads
nothing; an export with nothing to draw resolves without one. The same
commands run from the palette, with no one to hand the file to, download it
themselves. An id that is not a view action of this scope, or no longer
applies, runs nothing.

**Present from the page view** is yours to compose: switch to the canvas with
your own mode toggle (you own its state and the persisted mode), then run
`canvas.present` on the new `std` once the canvas has mounted. Labre waits
100 ms, as the library's frame panel does ([Timing](#timing)).

**draw.io** (`canvas.export.drawio`) writes the selection when there is one,
the whole canvas otherwise, as one uncompressed draw.io page: a generic
rendering with roles as `labre-role` attributes, best effort and no round
trip (ADR 0019, amendment of 2026-10-14). It needs no host service, so it is
listed even where the PNG is not. It is also the interchange capability
`canvas:drawio:export`: a menu that lists one entry per `*:export`
capability skips that one, or shows draw.io twice.

### Exports of a view

Every file the view the editor shows can produce is a view action of section
`'export'`, and `getViewExports(std, mode?)` lists exactly those, in the
listing's order: draw them in ONE "Export…" menu, run the picked one with
`runViewAction`, and do what you want with the `{ file }` it resolves with
(ADR 0034, amendment of 2026-10-14). Nothing is downloaded behind your back.

| Id                                   | View         | Listed when                                  | The file                                                                                                        |
| ------------------------------------ | ------------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `canvas.export.png`, `.pdf`          | canvas       | an `ExportManager` is registered             | the canvas as you see it                                                                                        |
| `canvas.export.drawio`               | canvas       | always                                       | the selection, else the canvas, as a draw.io page                                                               |
| `canvas.export.svg`                  | canvas       | a `CanvasRenderer` paints the canvas         | the whole canvas as vector SVG; notes, frames, images and embeds are not drawn                                  |
| `canvas.export.<framework>.<format>` | canvas       | the board holds an element of that framework | the whole board in that framework's format: `bpmn.bpmn`, `c4.mermaid`, `uml.plantuml`, `uml.xmi`, `wardley.owm` |
| `page.export.markdown`, `.html`      | page, canvas | always                                       | the page; a zip (`index.md` or `index.html` beside `assets/`) when it holds images or files                     |

The framework entries are not registered commands: they are read off the
interchange registry, one per `*:export` capability a framework registered
(the canvas's own `canvas:drawio:export` excepted, it is
`canvas.export.drawio`). A framework whose flag is off registers no
capability, so its entry is not listed; a framework that adds a format is
listed with no change on your side. Their label is one key,
`com.labre.command.canvas.export.interchange` ("Export {{framework}} as
{{extension}}"), with `labelParams` `{ framework, extension }`, the
framework's name already resolved through your catalogue; their icon key is
`canvas.export.interchange`. Each reports its framework's telemetry
(`FrameworkElementAdded`, element `canvas:export-<format>`), and what the
writer could not say goes to `NotificationProvider` as a warning. The
selection exports each framework keeps on its own toolbar (`bpmn.exportXml`,
`uml.exportXmi`…) are not view actions.

**Flags.** A flag removes tooling, never an entry a document needs:
`frame: false` registers no `canvas.present`, so it is not listed. The grid
and the canvas's own exports are never gated; a framework's format follows
its flag.

A React menu, end to end:

```tsx
import { effect } from '@preact/signals-core';
import { useEffect, useState } from 'react';
import {
  getViewActions,
  runViewAction,
  type ViewAction,
} from '@labre/affine/host-panels';

function ThisViewSection({ std, mode }: Props) {
  const [actions, setActions] = useState<ViewAction[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(
    () => effect(() => setActions(getViewActions(std, mode))),
    [std, mode]
  );

  const run = (action: ViewAction) => {
    setBusy(action.id);
    runViewAction(std, action.id)
      .then(({ file }) => {
        if (file) download(file.blob, file.filename);
      })
      .catch(() => toast(t('editor.exportFailed')))
      .finally(() => setBusy(null));
  };

  return actions.map(action => (
    <button
      key={action.id}
      role={action.checked === undefined ? 'menuitem' : 'menuitemcheckbox'}
      aria-checked={action.checked}
      disabled={action.disabled || busy !== null}
      data-testid={`view-action-${action.id}`}
      onClick={() => run(action)}
    >
      {action.label}
      {busy === action.id && <Spinner />}
    </button>
  ));
}
```

## The other direction

The editor asks the host to show a panel through four seams, one per panel the
library itself opens: `ArtefactCatalogueExtension`, `SelectionPaneExtension`,
`OutlinePanelExtension` and `PropertiesPanelExtension`. Each says what disappears when it is absent or
`null` in [04-host-seams.md](04-host-seams.md); there is no universal router.

There is no frame panel seam (ADR 0034): nothing in the library opens one.
Mount your own beside the editor. The "Present" button is the host's too:
`std.get(GfxControllerIdentifier).tool.setTool(PresentTool, { mode: 'fit' })`,
`PresentTool` from `@labre/affine/blocks/frame`, after switching to edgeless.

## The properties panel

The library draws no page properties panel. The title band (the chips under the
page title and at the head of the page note) asks the host to show one
through `PropertiesPanelExtension`, and is fed by `TitleBandExtension`
(both from `@labre/affine/shared/services`, rows in
[04-host-seams.md](04-host-seams.md)). Your panel reads and writes the same
sheet you hand the band, from your own store: the band never caches a value,
so a write your panel makes shows in the chips as soon as your `sheet$`
signal changes.

```ts
import {
  PropertiesPanelExtension,
  TitleBandExtension,
} from '@labre/affine/shared/services';
import {
  formatPropertyValue,
  type PropertiesPanelRequest,
  type TitleBandProperty,
} from '@labre/affine/host-panels';

const extensions = [
  TitleBandExtension({
    sheet$: docId => sheets.signalFor(docId), // ready: the visible properties
    set: (docId, propertyId, value) => sheets.write(docId, propertyId, value),
    add: docId => openWorkspacePropertySettings(docId), // the band's "+"
    collapsed$: docId => deviceCollapsed(docId),
    setCollapsed: (docId, collapsed) => rememberCollapsed(docId, collapsed),
    notShown$: docId => childrenNotShown(docId), // the "Not shown" row, both views
  }),
  PropertiesPanelExtension({
    open: (request: PropertiesPanelRequest) => sidebar.showProperties(request),
    close: () => sidebar.hideProperties(),
    // Optional (since 4.2): ['page'] keeps your panel for the page sheet
    // and leaves a database view's "Properties" to the data-view's menu.
    // scopes: ['page'],
  }),
];

// In the panel, a value reads as its chip does.
const text = (property: TitleBandProperty) =>
  formatPropertyValue(property, locale);
```

| Gesture                                | Call                                                                            | Note                                                                                                                                                                                                                                    |
| -------------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The band's panel button                | your `open({ scope: 'page', docId })`                                           | the request names the page; open your panel on its sheet. a page's properties are yours to draw                                                                                                                                         |
| A database view's options "Properties" | your `open({ scope: 'source', docId, blockId, sourceId, databaseId?, viewId })` | the database block's source (`sourceId` is the block id for a view with no `sourceId`; `databaseId` only for a view reading another database's source, ADR 0035 amendment of 2026-10-30) and the view; mount the library's panel, below |
| Show a value as a chip does            | `formatPropertyValue(property, locale?)`                                        | option labels for a select, the number preset's format, a localized date; `''` for an empty value and for a checkbox, which is a mark you draw                                                                                          |
| Tell an empty value                    | `isPropertyValueEmpty(property)`                                                | nullish, a blank string or an empty list; `false` is a value                                                                                                                                                                            |
| Write a value                          | your own store, then your `sheet$` signal changes                               | the band and your panel share one source; the library never applies a value                                                                                                                                                             |

For `scope: 'source'` the library draws the panel: mount
`affine-database-properties-panel` (`@labre/core-database/view`, defined by
the bundle's effects) where you want it, with the editor's `std` and the
request. It is the table view's own properties list (show, hide, reorder,
the property menu), with "Show all" / "Hide all" and a Close button that
calls your `close()`; it writes through the view, as the popover does, and
says "This database is not shown on the page." when the block is gone.

```ts
const panel = document.createElement('affine-database-properties-panel');
Object.assign(panel, { std: editor.std, request });
sidebar.mount(panel);
```

## What the module promises

- **It only widens.** In a minor, a function keeps its name and its
  parameters, a new parameter is optional, and no return gains `null`
  (`host-panels-signature.unit.spec.ts`).
- **A verb your panel needs and cannot find here is a gap in this module**,
  not a reason to import a widget package: open an issue on the library.

Back to [the documentation index](../README.md).
