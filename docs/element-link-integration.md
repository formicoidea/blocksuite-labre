# Element link — host integration contract

Edgeless drawing elements (shape / text / connector / group) can carry a link to
an existing doc **or** an external URL. On hover, a small arrow
(`edgeless-element-link` widget) opens the target. This is the minimal
counterpart to "Create linked page" — no embed card, just a reference stored on
the element.

The library ships the **UI and the data fields**; it depends on the host
(labreapp) for the **doc picker** and **where the doc opens**. Both are existing
provider contracts already used by other features, so wiring is typically
**zero extra code** in the host.

## What the library provides

- **Storage** — two optional fields on `GfxPrimitiveElementModel`
  (`@labre/std/gfx`): `externalLink?: string` and `linkedDocId?: string`. At most
  one is set. Backward-compatible (old documents read `undefined`, no migration).
- **Menu** — `Link` / `Edit link` / `Remove link` in the edgeless element
  context menu (`packages/affine/blocks/root/.../toolbar/more.ts`).
- **Hover arrow** — `edgeless-element-link` widget, registered with the
  `edgeless-selected-rect` view extension.
- **Frame preview** — a frame, group or canvas content shown in a page
  (`affine:surface-ref`) draws a transparent button over each element of it
  that carries a `linkedDocId` and is not hidden for everyone (a Wardley
  component: its group, which is what `Link` links). Its name is the
  element's own label (`com.labre.surface-ref.open-linked-page-named`), never
  the target's title. A click or Enter opens the page and does nothing else:
  no block or element is selected, the framing stays as it is, the document
  stays in page mode. `externalLink` gets no button there (`link-targets.ts`).

> **Not to be confused with `pivotDocId`.** A third doc-id-shaped field now sits
> on the same class, and it is a different concept: `linkedDocId` is a
> **hyperlink** (where does this arrow take me — one target per element,
> exclusive with `externalLink`, picked from `QuickSearchProvider`, opened by
> the hover arrow), while `pivotDocId` is an **identity** (what is this element
> an occurrence of — many elements across many boards may carry the same value,
> set by the `pivot.bind` command, read only by the host through
> `PivotPropertiesProvider`; ADRs 0005/0006). An element may legitimately carry
> both, and no code should read one as a stand-in for the other. Nothing in this
> document applies to `pivotDocId`: it opens nothing and renders nothing.

## What the host must register

| Capability          | Provider (lib identifier)                                                                 | Already used by                  |
| ------------------- | ----------------------------------------------------------------------------------------- | -------------------------------- |
| Pick a doc or URL   | `QuickSearchProvider` (`@labre/affine-shared/services`)                                   | bookmark "add link", embed doc   |
| Open the linked doc | `RefNodeSlotsProvider` (`@labre/affine-inline-reference`) — subscribe to `docLinkClicked` | `@`-references, embed linked doc |

There is no separate side-panel seam: the document side-view is wherever the
host's `docLinkClicked` handler opens the linked doc (see the checklist below).
The panel seams the library does have (catalogue, selection pane, outline) are
in [`integrate/04-host-seams.md`](integrate/04-host-seams.md); none of them
opens a document (ADR 0034).

Behaviour when absent:

- No `QuickSearchProvider` → `Link` / `Edit link` are **hidden** (they would
  no-op). `Remove link` stays available. Nothing breaks.
- No `RefNodeSlotsProvider` → clicking the arrow on a doc link does nothing; URL
  links still open via `window.open`. A frame preview draws no button.

## Data flow

1. **Set** — menu item calls `QuickSearchProvider.openQuickSearch()`. Result:
   - `{ docId, params? }` → store `{ linkedDocId: docId }`
   - `{ externalUrl }` → store `{ externalLink: url }`
2. **Open** (hover arrow, or a frame preview's button: click / Enter / Space):
   - `linkedDocId` → `RefNodeSlotsProvider.docLinkClicked.next({ pageId, host })`
     — the host routes this to wherever it opens doc references. When it lists
     its modes with `OpenDocExtension`, Ctrl/Cmd+click and the middle button add
     `openMode: 'open-in-new-tab'`, and the right click on the arrow or the
     button, and the element's « More » menu, offer those modes
     ([« Opening a page »](integrate/04-host-seams.md)).
   - `externalLink` → `window.open(url, '_blank')`.

## Host verification checklist

- [ ] `QuickSearchProvider` registered → `Link` appears on a selected shape and
      its modal returns a doc id or URL.
- [ ] The `docLinkClicked` handler opens the linked doc **in the document
      side-view** for this case (not only the active view), matching the desired
      UX. Our event carries `{ pageId, params?, openMode?, host }` — same shape as every
      other doc link, so the existing handler should cover it unchanged.
- [ ] External-URL links open in a new tab.
- [ ] A frame shown in a page: the linked component opens its page in the same
      side-view, and the handler resolves whether this reader may read it
      (the library sends an id and nothing about the page).

> Note: the standalone playground does **not** register `QuickSearchProvider`,
> so the menu items are hidden there by design. Test the full pick→open flow in
> labreapp (or register a stub `QuickSearchExtension` in a dev harness).

> **Not to be confused with the document link either.** This page is about a
> link an element CARRIES. The opposite gesture — copy a link TO the document
> currently open, so it can be pasted into a text as a reference — is the
> `doc.copyLink` command (`Ctrl/Cmd+Alt+L`), which reads
> `GenerateDocUrlProvider` and is **unavailable** when the host registers none.
> Its return path is `ParseDocUrlProvider`. Both seams are in
> [`integrate/04-host-seams.md`](integrate/04-host-seams.md).
