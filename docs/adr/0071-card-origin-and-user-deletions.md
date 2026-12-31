# 0071. The origin of a page's card, and deletions the user asked for

- Status: proposed
- Date: 2026-12-30
- Red zone: the stored format of `affine:embed-linked-doc` and
  `affine:embed-synced-doc` (`packages/affine/model`)

## Context

A host arranges its pages in a tree and lets a page hold cards of its child
pages. Its product owner decided that deleting the card a child page was
created with sends that page to the trash, while deleting any other card, a
mention or a link leaves it alone; undo brings both back; and what still points
at a trashed page says so.

Nothing in a document told the two kinds of card apart. Nothing told the host
that a user deleted something either: the store's `blockUpdated` says a change
is local, which a cut, a drag, a conversion and an undo are too. And a card
drew a trashed page and a page missing from the workspace alike.

The library does not learn what a child page or a trash gesture is. It records
where a card comes from, reports deletions and draws states.

## Decision

### 1. `origin` on the doc cards

Both blocks gain an optional `origin?: boolean`:

- `true`: written with the page it shows (slash "New page", the selection or a
  note turned into a page, "Create linked page" on the canvas);
- `false`: a link to a page that already existed (page search, pasted address,
  a mention turned into a card or an embed, a page dropped by the host, "Show
  here", a drop from another page, a reference to a canvas element pasted in
  another document, a template, an imported citation);
- absent: a card older than this field. The library never guesses. A host that
  knows better writes the field itself, outside the history:
  `store.withoutTransact(() => store.updateBlock(card, { origin }))`.

Every creation writes one of the two values. The field follows the card through
a style change, undo, the card and embed views and, in its document, a move, a
cut and its paste.

**At most one `true` per page in a document.** A copy (paste, duplicate,
alt-drag) of a card whose original is still there becomes `false`
(`settleCopiedOrigin`); a cut card, whose original is gone, stays `true`; an
absent value stays absent.

**The mark never leaves its document.** A card pasted, dropped or inserted from
another document is `false` there, cut or copied, marked or not; so is a card out
of a template, an import, or a snapshot that does not say its document, and the
cards a selection takes to the page it is turned into. A mark kept there would
wait for the child page to be moved under that document: deleting the copy would
then trash the page. A mark lost keeps a page. A slice says its document
(`pageId`); the canvas clipboard now does too, and a block pasted alone takes it
as an argument (`sourceDocId`), unknown being another document.

A page can still be moved away from the document of its original card, so a host
checks that this document is the page's parent before acting. Two people pasting
the same cut card at the same time can each write a `true`: a host acts on the
last one that leaves. An original brought back by `restore()` (below) keeps its
mark, and a copy pasted meanwhile becomes `false`, outside the history
(`settleRestoredOrigin`).

**A card turned into an inline mention loses the field.** A mention has none,
and turning it back into a card makes a link (`false`). Accepted: a mention is
only a reference.

No migration and no schema version: the field is `undefined` by default and an
older reader keeps it unread. Adapters are unchanged: HTML, Markdown and plain
text export neither carry it nor need it, and a snapshot carries it as any
other prop.

### 2. `UserDeletionProvider`, an optional seam

`UserDeletionExtension({ onDelete })` (`@labre/std`) is called once per gesture
that removed blocks, after the document changed, with every block removed,
nested ones included (`{ id, flavour, props }`). It may answer
`{ undo, redo }`, which ride on the gesture's undo step, and may call
`restore()` later, to refuse: the blocks return, the edits made since stay, and
there is nothing to redo.

**Only an explicit deletion is told.** A deletion that is missed keeps a page,
which harms nobody; one reported by mistake sends somebody's page to the trash.
In doubt, a gesture is silent. So every gesture told is synchronous: it is over
before `onDelete` runs, and only what it entails (ADR 0072) joins its undo step.

The intent is in the gestures, so each one says so, by running through
`runUserDeletion(std, gesture)`: Delete and Backspace on blocks and on canvas
elements, a text selection across blocks deleted or typed over, the delete entry
of the toolbars and menus, the eraser, the slash menu's Delete, a database's
rows (the key and the menus, through `deleteRowsAsked`) and the database itself.
A lower common place does not exist: the commands, the data source and the store
methods below them serve the cut and the conversions too, and a filter there
would have to guess. A native input is told only if its `inputType` is on the list
of those that delete or type (`range-binding.ts`). A spelling correction is not
one: Firefox announces it with the word as target range while another selection
may still be there, so the text that holds the word replaces it and the
selection is left alone. A composition that is given up (it ends with no text)
writes nothing, over several blocks as in one, although the browser has taken
the selection out of its own DOM. A gesture that removes
blocks and does not go through the wrapper is silent, which is the safe side:
a page is kept.

Silent by design: cut, a paste over a selection, move, drag, conversion and turn into, undo and redo, a
remote change, a write by code, the closing of a document. Joining two
paragraphs is silent as well: their text and their children stay, and a caret
beside a card only selects it.

Without a provider the wrapper only runs the gesture. With one, a gesture is an
undo step of its own, before and after, even inside a `captureOnce`, which it
cuts in two (`Store.captureApart`): the host must be able to refuse it alone.
What code deletes when the step before closes belongs to that step and is not
told.

The history half lives in the store's `HistoryExtension`: `ride(hooks)` and
`takeBack(hooks)`. The page drop, which had its own copy of the first, uses it.

**`restore()` never breaks the tree.** Other people write between the deletion and
the refusal. A block they placed elsewhere keeps that place and is not put back in
the old one; a block whose parent is gone does not come back, nor what it held;
`restore()` answers `false` when none did. It settles what this document knows at
that moment: a peer's move that arrives later merges as after any undo.

### 3. Two states instead of one

A card, an embed and a mention say "In trash" for a page the host marked
`trash`, and "Unavailable" for a page that is not in the workspace, in words
beside the title, whatever the card's style and size, a citation included. A mention is struck
through only when its page is unavailable. The host's translation service gets
`com.labre.embed.linked-doc.trashed` and `.unavailable`.

## Consequences

- A new way to insert a doc card must write `origin`; a new deletion gesture
  must run through `runUserDeletion`. `doc-card-origin.spec.ts` and
  `user-deletion.spec.ts` (integration) list the ones that exist.
- A host's `onDelete` runs synchronously and must not wait there: it answers
  its `undo` / `redo` at once and does its own work after, calling `restore()`
  if that work is refused.
- Cutting or pasting over an original card keeps its page, even if the card is
  never pasted back: the page is then in the host's tree only.
