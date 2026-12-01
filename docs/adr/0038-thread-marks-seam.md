# ADR 0038 — A "has a thread" seam: marks and "Discuss", ids and counts only

- Status: accepted (2026-10-15)
- Deciders: Mathieu Jolly
- Not a red zone: no stored field, no schema, no write to the document, no
  CI or publishing change. A new workspace package lands in core.
- Relates to [ADR 0003](./0003-telemetry-bus-and-taxonomy.md) (the library
  emits, the host transports), [ADR 0023](./0023-every-displayed-string-through-a-key.md)
  (every string a key), [ADR 0031](./0031-canvas-layers-hide-and-grid.md)
  (what a viewer does not see) and [ADR 0034](./0034-panel-seams-and-host-panels-facade.md)
  (one seam per thing the library asks of the host, one façade for the
  host's calls).
- Host side, in the Labre app, never restated here: labre ADR-0048 « Fils et
  ancres » §10 (the requirements this seam answers) and its module
  `apps/web/src/modules/thread/`.

## Context

Labre v2 makes the discussion one object, the thread, which the host keeps
in SQL with its anchors (labre ADR-0048). A thread may anchor to a block, in
either view, or to a canvas element. The editor has to show what has a
discussion and let a reader start one from any block or element, and only
the editor knows where a block is drawn and what it says.

What the library already had did not fit:

- **AFFiNE's `CommentProvider`** writes the comment id into the block
  (`block.props.comments`, through `BlockCommentManager`), so a discussion
  would live in the document and in the host's database at once; it changes
  the content on load and ignores canvas elements entirely. Its toolbar
  button, `blockCommentToolbarButton`, sits on a dozen block toolbars and on
  no surface element or framework board.
- **No widget marks a block from the outside** except `remote-selection`,
  which draws collaborators' selections over blocks in the page view and over
  elements on the canvas. It is the model for where a mark is drawn, not a
  place to put one.

## Decision

1. **One seam, `ThreadMarksProvider`**, in `@labre/affine-shared/services`,
   registered with `ThreadMarksExtension({ marks$, openThread } | null)`
   (`di.override`, like the panel seams), read with `std.getOptional`:

   - `marks$: ReadonlySignal<readonly ThreadMark[]>`, with
     `ThreadMark = { targetType: 'block' | 'element', targetId, count, unread }`,
     for the mounted document;
   - `openThread({ docId, targetType, targetId, excerpt })`.

   The library never learns what a thread is: ids and counters in, ids and an
   excerpt out. Absent or `null`, no mark and no action.

2. **The excerpt is the library's** (`threadExcerpt(std, target)`), because
   it knows the content: a block's text, then its descendants' (a canvas note
   reads as its paragraphs); a canvas block with no text and a canvas element
   read as the selection pane names them (`selectionPaneRowLabel`: a frame or
   group title, an element's text or label sibling, its role, its kind); any
   other textless block reads as its kind. Whitespace collapsed, at most
   `THREAD_EXCERPT_MAX` = 280 code points, an ellipsis included.
3. **One widget, both views** (`affine-thread-marks-widget`, package
   `@labre/affine-widget-thread-marks`), mounted on the root like
   `remote-selection`: in the page view a mark sits in the right gutter at the
   top of the block; on the canvas it is centred on the top-right corner of
   the model's bound (or of a block inside a note). It is the existing
   `icon-button` with `CommentIcon` and the count, `active` (accent) when
   unread; nothing is drawn anew. An id the editor cannot find, a mark at
   `count <= 0`, and a target this viewer does not see (the renderers'
   `isPainted` for an element, the local hide for a canvas block) are skipped.
   Two marks on one target are one mark. A click is `openThread`.
4. **One toolbar module, "Discuss"** (`com.labre.thread.discuss`, `CommentIcon`),
   registered under `toolbarModuleKey('affine:*', 'thread')` and
   `toolbarModuleKey('affine:surface:*', 'thread')` (the bare
   `affine:surface:*` is the root's canvas module). The toolbar merges entries
   by id, so a canvas row shows it once. It shows when the seam is there and
   the row speaks for ONE target: one canvas model (a primitive is an
   `element`, a canvas block a `block`), a text selection within one block, one
   selected block. Never the page or the surface itself. A new block or
   framework inherits it by doing nothing.
5. **Nothing is written.** No prop, no id in the content, no write on load or
   on reading an excerpt. Not `CommentProvider`, not
   `blockCommentToolbarButton`; both stay as they are for hosts that use them.
6. **No flag.** The seam decides; a discussion is never gated (labre P5), and
   a mark is chrome over content, never content.
7. **No telemetry of its own.** The host's `openThread` is the event; the
   library would only restate it.

## Consequences

- The seams table gains a row; `@labre/affine/host-panels` exports
  `ThreadMarksExtension`, the types and `threadExcerpt`, held by
  `host-panels-signature.unit.spec.ts`.
- Guards: `shared/src/__tests__/services/thread-marks-null.unit.spec.ts`
  (absent and `null` answer nothing), `widgets/thread-marks/src/__tests__/thread-marks.unit.spec.ts`
  (no mark and no button without a provider, absent ids ignored, the action's
  request, the 280 cut) and `all/src/__tests__/thread-marks.unit.spec.ts`
  (registered in both scopes without a DI collision, excerpts read off a real
  document, nothing written); `integration-test/src/__tests__/page/thread-marks.spec.ts`
  (a mark beside a paragraph and on a shape's corner, none for an absent id
  or without the seam, "Discuss" from a selected block and a selected
  element).
- A block whose toolbar never shows (one with no toolbar module of its own and
  not a paragraph, list, code or image, e.g. a divider in the page view)
  offers no "Discuss" from its own selection; a text selection or its mark
  still reaches it. `ponytail:` a block-level "Discuss" in the drag handle's
  menu is the upgrade path if a reader asks for it.
- The mark's geometry is client rects recomputed once a frame at most on
  marks, document, view, canvas, scroll and resize changes. `ponytail:` a
  page of several hundred marked blocks measures each on every refresh; a
  visibility filter on the page view's viewport is the upgrade path if a
  budget test shows it.
- A host without the seam pays nothing: the widget renders nothing and
  subscribes to nothing when `ThreadMarksProvider` is absent at mount.

## Amendments

### 2026-10-15: a run of text, anchored without a write

Labre's discussions may anchor to a text selection, not only to a block
(labre P5, contrat « fil, conversation, thread » §1). The seam widens; no
field becomes required, so a host built against the first shape compiles and
behaves as before.

- **`ThreadTextRange = { start: string; end: string }`**, optional `range` on
  `ThreadOpenRequest` and on `ThreadMark`. Each string is a Yjs relative
  position on the block's `Y.Text` (`Y.createRelativePositionFromTypeIndex`,
  `Y.encodeRelativePosition`, then base64): `start` sticks to the first
  selected character (`assoc = 0`), `end` to the last one (`assoc = -1`), so
  typing right after the run does not grow it. Opaque to the host, which
  stores and returns the strings unchanged. `ThreadMarkTargetType` does not
  gain `'text'`: a union a host `switch`es on never widens in a minor, and a
  text anchor that lost its run degrades to the block it already names.
- **"Discuss" on a text selection** targets the block the selection starts
  in, with the selected run of it; a selection over several blocks takes the
  first one, on the part of it that is selected. `excerpt` is then that text,
  cut by `truncateThreadExcerpt`. This replaces §4's "a text selection within
  one block" (a selection over several blocks offered nothing). A collapsed
  caret still speaks for the block, without `range`.
- **The widget highlights a mark's run** in the page view, resolved with
  `Y.createAbsolutePositionFromRelativePosition` on every render and drawn as
  the client rects of `std.range.textSelectionToRange` (the technique of
  `doc-remote-selection`), in the `block/comment/*` colours, with no pointer
  event. It also follows the document's updates, since a text edit is no
  block update. A click on the run with nothing selected (`window.getSelection()`
  collapsed, so a drag-select is not a request) calls `openThread` with the
  run's `range` and its current text; the click is not consumed, the caret
  lands where it was put. A run that does not resolve (its text deleted, a
  forged string, another block's position, a detached text) is not drawn and
  never throws; the block's mark stays.
- **Still nothing written.** Encoding and resolving a relative position read
  item ids; no prop, no attribute in the text. AFFiNE's inline comment
  (`packages/affine/inlines/comment`) is not used: it writes `comment-<id>`
  into the delta and erases what its provider no longer knows.

Consequences:

- `@labre/affine/host-panels` also exports the `ThreadTextRange` type, held by
  `host-panels-signature.unit.spec.ts`; the widget package depends on `yjs`
  (already a dependency of every host).
- Guards: `widgets/thread-marks/src/__tests__/text-range.unit.spec.ts`
  (round trip, edits before, inside and after, a peer's edits, deleted run,
  forged or foreign strings, no provider, no `update` on the `Y.Doc` while
  encoding, quoting, offering "Discuss" or drawing) and the text-selection case
  of `integration-test/src/__tests__/page/thread-marks.spec.ts` (select,
  "Discuss", the run highlighted over its words, a real click, the run gone
  once deleted while the block's mark stays).
- `ponytail:` a run in a canvas note keeps only its block's mark: the widget
  sits above the canvas and would paint over a shape covering the note.
  Drawing it there needs the canvas stacking, if a reader asks for it.
- `ponytail:` the run is redrawn whole on every document update, once a frame
  at most; a page with hundreds of anchored runs measures each one. A
  viewport filter is the upgrade path if a budget test shows it.
- Not done here, host side: detecting an orphan (the block gone) stays the
  host's, as before; finding the quote again after "Turn into" (a new block id)
  is a host gesture over the stored excerpt.

### 2026-12-01: "Discuss" on a database row, and the `doc` target

Context: the labre recette of 2026-11-25 found no way to discuss a row from a
database view: the table row's "⋯", the kanban card's "⋯" offered no
"Discuss", and the gallery and list showed only the open button, no menu.
The library holds no thread (principle: the host owns discussions), so the
row goes through this seam, not a new one.

Decision:

- Every preset's row or card menu (table desktop, virtual and phone, kanban
  desktop and phone, gallery and list) offers "Discuss"
  (`com.labre.thread.discuss`, the toolbar's key, now declared in
  `@labre/affine-shared/services` beside the seam) right after "Open". The
  engine stays seam-agnostic: `DataViewRendererConfig.discussRow` (optional)
  is the caller's; the database block sets it only when the editor has a
  `ThreadMarksProvider`, so a host without discussions sees no entry.
- What `openThread` receives (`databaseRowThreadRequest`, database block):
  a row that is a **block** (an inline database) is
  `{ docId: <the document holding the database>, targetType: 'block', targetId: <row id> }`,
  exactly as the block toolbar would send it; a row that is a **document** (a
  hosted source with `rowsAreDocuments`, whose row id is the document id) is
  `{ docId: <row id>, targetType: 'doc', targetId: <row id> }`: the whole
  document. `excerpt` is the row's title as the view draws it, cut by
  `truncateThreadExcerpt` (moved to the shared seam file, re-exported by the
  widget).
- `ThreadMarkTargetType` gains `'doc'` (append-only). The editor draws no
  mark for a `doc` target: a row's page shows its discussions where the host
  opens it.
- `'doc'` is opt-in: `ThreadMarksService.docTargets?: boolean`. Without
  `docTargets: true` a row that is a document offers no "Discuss", so a host
  written for `block | element` never receives a `doc` target
  (`openThread` is a method, bivariant: its compiler would not have said).
  A row that is a block is offered to every host with the seam. A row of
  any other hosted source (a record only the host knows) offers no
  "Discuss": no target names it.
- Gallery and list gain the table's hover pair: open, then "⋯" opening the
  row menu (open, discuss, insert before and after in the row's group, delete),
  "⋯" not drawn read-only, as a table's.

Consequences:

- A host that sets `docTargets: true` handles `'doc'`: it is the only way a
  document row is named. Nothing is written to the document.
- The menus are where a row is discussed: like the table's "⋯", none is
  offered read-only, so a reader with no write right cannot start a
  discussion from a view. `ponytail:` a read-only menu holding only "Open"
  and "Discuss" is the upgrade if the product asks for it.
- Guards: `database/engine/src/__tests__/row-menu-discuss.unit.spec.ts` (each
  preset, with and without `discussRow`), `gallery-list-views.unit.spec.ts`
  (the hover pair, read-only), `database/block/src/__tests__/discuss-row.unit.spec.ts`
  (the request for a block row and a document row, the excerpt bound, the
  `docTargets` opt-in).

### 2026-12-01 (2): a row's discussion bubble

Context: the PO asked, the same day, for a sign on a database row that has
a discussion, « visible même quand la ligne n'est pas hover », that slides
left on hover to leave room for the open and "⋯" pair.

Decision:

- No new seam and no new type: the host says which rows have a discussion
  with the marks it already publishes on `marks$`, in the editor that shows
  the view. The target is the one "Discuss" sends for that row: a `doc` mark
  on the row id for a row that is a document (counted only with
  `docTargets: true`), a `block` mark on the row id for a row that is a
  block. `count` (above 0) and `unread` are read; `range` means nothing on a
  row. The `doc` target is therefore no longer "never drawn": it is drawn on
  the row that names that document, and nowhere else.
- The engine stays seam-agnostic: `DataViewRendererConfig.rowThreadMark`
  (optional) answers `{ count, unread }` for a row, read while rendering; the
  database block sets it beside `discussRow` (`databaseRowThreadMark`).
- `renderRowThreadMark` draws the bubble (the thread-marks widget's chip:
  icon, count, accent when unread) where each view's pair shows: the table's
  title cell, the kanban card, the gallery card and the list row, each at
  its pair's top right. On a phone (table, kanban) the ops are always drawn,
  so the bubble stays beside them, before « Open », and never slides. At rest it sits there; when the pair shows it slides
  left by the pair's width (`--dv-row-ops-shift`, 200 ms, none under
  `prefers-reduced-motion`). The title stops before it. A click asks for the
  row's discussion as "Discuss" does, read-only included (reading writes
  nothing).

Consequences:

- A host that publishes row marks sees them as soon as the bubble ships;
  one that does not sees nothing new.
- Guards: `database/engine/src/__tests__/row-thread-mark.unit.spec.ts` (no
  bubble without a mark or a count, the count, the accent, the click),
  `database/block/src/__tests__/discuss-row.unit.spec.ts`
  (`databaseRowThreadMark`: a document row reads its `doc` mark, a block row
  its `block` mark).
