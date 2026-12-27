import { createIdentifier } from '@labre/global/di';
import type { BlockSnapshot, DeltaInsert, ExtensionType } from '@labre/store';
import type { ReadonlySignal } from '@preact/signals-core';

import type { SelectOptionGroup } from '../consts/select-option-groups.js';

/** One source of a host database, as the picker lists it. */
export interface DataSourcePickerSource {
  /** What a view stores as its `sourceId` (ADR 0035 §8). */
  id: string;
  /** Display name, already localized by the host. */
  title: string;
}

/** One database the host offers a view of. */
export interface DataSourcePickerDatabase {
  /**
   * What a linked view stores as its block's `externalSourceId`: the value
   * the host's `DatabaseDataSourceProvider` reads back to build the view's
   * data source. Opaque to the library (the Labre app writes
   * `labre-base:<uuid>`, labre ADR-0046).
   */
  id: string;
  /** Display name, already localized by the host. */
  title: string;
  /** Its live sources, in the host's order; the first is the default. */
  sources: readonly DataSourcePickerSource[];
}

/** A property of a source as a view refers to it (an import's correspondence). */
export interface DataSourcePickerProperty {
  /** The property id the views store. */
  id: string;
  name: string;
  /** The property type (`title`, `select`, `number`…). */
  type: string;
  /** A select's options: a filter on it stores their ids. */
  options?: readonly {
    id: string;
    value: string;
    color?: string;
    group?: SelectOptionGroup;
  }[];
}

/**
 * A view of another database, or a saved view template, to copy into this
 * database: never linked, the copy is a new view of this database.
 */
export interface DataSourcePickerImportedView {
  /** ADR 0065. Send the referenced entry with the view, outside its data. */
  miniAppContents?: Readonly<Record<string, string>>;
  /** The stored view as read there (`props.views[i]`, or a template). */
  view: Readonly<Record<string, unknown>>;
  /** The properties of the source the view read there. */
  properties: readonly DataSourcePickerProperty[];
  /**
   * Source property id → property of this database, or `null` to ignore
   * it. An id left out is ignored. A filter or a sort on an ignored property
   * is removed, a column of it is dropped, a grouping by it is undone, a
   * colour rule reading it is removed whole (ADR 0036). `remapView` of the
   * database editor counts each, for a dialog to say what is lost.
   */
  mapping: Readonly<Record<string, string | null>>;
}

/** What `importView` hands the host: where the copy lands, and the verb. */
export interface DataSourcePickerImportRequest {
  /**
   * The database of the source the copy reads, as `list()` names it: the
   * block's, or the current view's own when it reads a source of another
   * database (`crossDatabaseViews`).
   */
  databaseId: string;
  /** The source the copy reads (the current view's); absent, the implicit one. */
  sourceId?: string;
  /** The properties of that source, for the correspondence. */
  properties: readonly DataSourcePickerProperty[];
  /** The layouts this database can add (preset types). Any other is refused. */
  layouts: readonly string[];
  /**
   * Add the copy as a new view and show it; its id, or `null` when nothing
   * was added (the page turned read-only, a layout not offered). One undo
   * step.
   */
  add(view: DataSourcePickerImportedView): string | null;
}

/**
 * The current view as a template (labre PRD REQ-DB-4): its layout, where its
 * pages open, its properties shown and their order, its grouping, its
 * conditional colours (`colorRules`, ADR 0036). Never its filters, its
 * sorts or a manual order: those belong to one view.
 */
export interface DataSourcePickerViewTemplate {
  /** Only the entry cited by this template, never its siblings' HTML. */
  miniAppContents?: Readonly<Record<string, string>>;
  /** The database of the view's source (the view's own, else the block's). */
  databaseId: string;
  sourceId?: string;
  /** The view's name, as shown. */
  name: string;
  view: Readonly<Record<string, unknown>>;
  properties: readonly DataSourcePickerProperty[];
}

/** One row of a table turned into a source (`createDatabaseFrom`). */
export interface DataSourcePickerRow {
  /**
   * The row's title as a rich-text delta: links, mentions (`reference`),
   * bold… Keep what your title property allows.
   */
  title: readonly DeltaInsert[];
  /**
   * Property id (of `DataSourcePickerContent.properties`) → the value as the
   * library stores it: a number, a boolean, a date's epoch milliseconds, a
   * select's option id (or ids), a rich text as a delta. A property left
   * out has no value.
   */
  values: Readonly<Record<string, unknown>>;
  /** The row's nested blocks, for its page body; empty when it has none. */
  body: readonly BlockSnapshot[];
}

/** What `createDatabaseFrom` turns into a database. */
export interface DataSourcePickerContent {
  /** The database's name: the table's title, or empty for you to name it. */
  title: string;
  /**
   * Its properties in order, the title first (type `title`). Their types are
   * the library's (`title`, `rich-text`, `number`, `select`,
   * `multi-select`, `checkbox`, `date`, `link`, `progress`…): map each to
   * one of yours, or drop it.
   */
  properties: readonly DataSourcePickerProperty[];
  /** The rows, in order. */
  rows: readonly DataSourcePickerRow[];
}

/**
 * A view of a host database, where it is stored (ADR 0035 amendment of
 * 2026-10-29, "a host decides what a deleted view takes with it").
 */
export interface DataSourcePickerViewRef {
  /**
   * The database of the view's source, as `list()` names it: the view's
   * stored `databaseId` when it reads a source of another database
   * (`crossDatabaseViews`), else the block's `externalSourceId`.
   */
  databaseId: string;
  /** The view's stored `sourceId`; absent, the host's implicit source. */
  sourceId?: string;
  viewId: string;
  /** The document (store id) and the `affine:database` block holding it. */
  docId: string;
  blockId: string;
}

/**
 * What a host locks on one of its sources (ADR 0035 amendment of
 * 2026-10-29, "a host may lock a source's properties and its new rows").
 * Both apply to every view, in every document, that reads the source; a
 * read-only document is read-only whatever they say.
 */
export interface DataSourcePickerSourcePolicy {
  /**
   * No property of the source is added, renamed, deleted, duplicated or
   * changed in type, from any menu, button or shortcut. What one view does
   * with a property (hide, order, width, filter, sort, group, colour rules)
   * and every cell value stay editable, select options included.
   */
  propertiesLocked: boolean;
  /**
   * No row is added to the source ("New" and its menu, every "+", the
   * keyboard's new row). Existing rows stay editable and deletable.
   */
  rowsLocked: boolean;
}

/** The host's word on a name typed for a new source. */
export type DataSourcePickerSourceNameVerdict = 'ok' | 'empty' | 'taken';

/**
 * How a new source is named (ADR 0035 amendment of 2026-10-30, "a new
 * source is named in the menu"): the rule is the host's, the library only
 * draws the step.
 */
export interface DataSourcePickerSourceNaming {
  /**
   * The name the field opens with, called once each time the naming step
   * opens. It may resolve late (read your names first); a rejection opens
   * the field empty.
   */
  suggest(): string | Promise<string>;
  /**
   * Your verdict on `name`, as typed (untrimmed), on every keystroke: only
   * `'ok'` creates. Called after `suggest` has settled, so a list `suggest`
   * read is there to check against. MUST return synchronously and MUST NOT
   * throw; a throw reads as `'empty'`.
   */
  check(name: string): DataSourcePickerSourceNameVerdict;
}

/**
 * The host's answer to `renameSource`: `ok`, or a refusal and the sentence
 * shown under the field (already in the reader's language).
 */
export type DataSourcePickerRenameResult =
  | { ok: true }
  | { ok: false; message: string };

/** What `deleteView` hands the host: the view, and the verb that removes it. */
export interface DataSourcePickerViewDeletion extends DataSourcePickerViewRef {
  /** The view's name, as stored ('' when it has none). */
  viewName: string;
  /**
   * Remove the view from its block, as one undo step, and show the next
   * one. `false` when nothing was removed: the page turned read-only, the
   * view is already gone, or `remove` was already called.
   */
  remove(): boolean;
}

/**
 * Which gesture places the view of an existing source (`placeView`):
 * - `add-view`: "+ view" picks a source (of this database or another one);
 * - `linked-view`: "Linked view of a database" inserts a new block;
 * - `connect`: the creation popover's "Link an existing source" connects
 *   the block (or re-points its view) to a source;
 * - `change-source`: "Source" in a view's settings re-points the view.
 *
 * The union only widens.
 */
export type DataSourcePickerPlacementGesture =
  | 'add-view'
  | 'linked-view'
  | 'connect'
  | 'change-source';

/** What `placeView` hands the host: where the view goes, and the verb. */
export interface DataSourcePickerViewPlacement {
  gesture: DataSourcePickerPlacementGesture;
  /** The database the view will read, as `list()` names it. */
  databaseId: string;
  /** The source the view will store; absent, the host's implicit source. */
  sourceId?: string;
  /** The document (store id) the view lands in. */
  docId: string;
  /**
   * The `affine:database` block holding the view; absent for
   * `linked-view`, whose block `place()` creates.
   */
  blockId?: string;
  /** The view re-pointed (`change-source`, a `connect` that re-points). */
  viewId?: string;
  /**
   * Insert the view (or apply the new source) as one undo step. `false`
   * when nothing was written: the page turned read-only, the anchor or the
   * view is gone, the source is unknown, or `place` was already called.
   */
  place(): boolean;
}

/** The database block whose "No view" state asks for `noViewAction`. */
export interface DataSourcePickerBlockRef {
  /** The block's database (its `externalSourceId`), as `list()` names it. */
  databaseId: string;
  /** The document (store id) and the `affine:database` block. */
  docId: string;
  blockId: string;
}

/**
 * The host's action under "No view" (`noViewAction`). `label` and `hint`
 * are already in the reader's language. `menu`: `run` opens a menu (the
 * button says so to assistive technology). `run` receives the button, to
 * anchor a menu or return the focus to.
 */
export interface DataSourcePickerNoViewAction {
  label: string;
  hint?: string;
  menu?: boolean;
  run(anchor: HTMLElement): void;
}

/**
 * Why a view of one of your databases cannot be drawn now, as
 * `unreadableViewAction` hears it (issue #758): `'missing'`, your resolver
 * answered `null`; the others, the `{ unavailable }` reason you answered.
 * Never asked while a source is `'loading'`, nor for a reason this build
 * does not know. The union only widens.
 */
export type DataSourcePickerUnreadableReason =
  | 'missing'
  | 'trashed'
  | 'not-open'
  | 'unshared';

/** A view of one of your databases whose source cannot be drawn now. */
export interface DataSourcePickerUnreadableView extends DataSourcePickerViewRef {
  reason: DataSourcePickerUnreadableReason;
}

/**
 * One action under an unreadable view's status; `label` already in the
 * reader's language.
 * - `pick`: the library lists your existing sources (`list()`) on the
 *   button and re-points THIS view to the one picked, through `placeView`
 *   with the gesture `'connect'` and the view's id: the gesture the
 *   creation popover's "Link an existing source" sends when it re-points a
 *   view. Drawn only with the `core-database` bundle and while `list()`
 *   has a database.
 * - `create`: the library opens its naming step (`sourceName`), calls
 *   `createSource` for the BLOCK's database (never `createDatabase`), then
 *   re-points the view to the new source, with no `placeView` (a source the
 *   gesture created). Drawn only with the bundle and your `createSource`.
 * - `run`: yours, as `noViewAction.run`; `menu` says it opens a menu.
 */
export type DataSourcePickerUnreadableViewAction =
  | { kind: 'pick'; label: string }
  | { kind: 'create'; label: string }
  | {
      kind: 'run';
      label: string;
      menu?: boolean;
      run(anchor: HTMLElement): void;
    };

/** What you offer under an unreadable view's status (`unreadableViewAction`). */
export interface DataSourcePickerUnreadableViewActions {
  /** Replaces the hint under the reason's title. */
  hint?: string;
  /**
   * At most two, drawn in this order, alike (no primary button): the order
   * is the emphasis. Any further action is ignored.
   */
  actions: readonly DataSourcePickerUnreadableViewAction[];
}

/**
 * The data-source picker (ADR 0035 §9c, issue B12): the host lists the
 * databases and sources a view may read, and creates them. The library draws
 * the picker (`@labre/affine-database-editor`), inserts the view and never
 * learns where a database lives.
 *
 * The identifier lives in core, not in the bundle §9c named: core's own
 * slash entries that create a database read `createDatabase` (§5), and a seam
 * identifier lives in the lowest package that reads it (§3).
 */
export interface DataSourcePickerService {
  /**
   * The databases on offer. MUST return synchronously and MUST NOT throw: the
   * signal may start empty and fill later, the picker redraws.
   */
  list(): ReadonlySignal<readonly DataSourcePickerDatabase[]>;
  /**
   * Create a database; it resolves to the new one, with at least one source,
   * or `null` when nothing was created (the user cancelled, the host
   * refused). Absent, nothing creates a database: this is the host's kill
   * switch, and the creating slash entries ("Table View", "Kanban View")
   * leave the menu.
   */
  createDatabase?(
    sourceName?: string
  ): Promise<DataSourcePickerDatabase | null>;
  /**
   * No native table beside your databases (ADR 0035 amendment of
   * 2026-10-29). The source decides, never the row count: a database block
   * with no source (`externalSourceId`) and no row, or whose source you no
   * longer resolve, draws an empty view with "Connect a source" (it
   * reopens the creation popover); one with no source but native rows shows
   * them read-only; a connected one with no row is an ordinary table.
   * Closing the popover writes nothing. Absent or `false`: as in 1.0.
   */
  requireSource?: boolean;
  /**
   * Create a database holding `content` and resolve to it, with at least one
   * source, or `null` when nothing was created (ADR 0035 amendment of
   * 2026-10-29, "turn into a source"). One call, so the rows land together
   * or not at all. With `requireSource`, "Create Table" on selected
   * paragraphs and "Move into a database" on a database with native rows
   * call it, then connect the block to the database's first source in one
   * undo step; an undo leaves your database in place. Absent, both are
   * hidden when a source is required.
   */
  createDatabaseFrom?(
    content: DataSourcePickerContent
  ): Promise<DataSourcePickerDatabase | null>;
  /**
   * With `createDatabaseFrom`: you keep a row's nested blocks as its page
   * body (`DataSourcePickerRow.body`). Absent, a conversion whose rows have
   * nested blocks is refused with a notice and writes nothing.
   */
  rowBodies?: boolean;
  /**
   * Create a source in `databaseId`; it resolves to the new source, or
   * `null`. Absent, the picker offers no "New source".
   */
  createSource?(
    databaseId: string,
    sourceName?: string
  ): Promise<DataSourcePickerSource | null>;
  /**
   * Name a new source where it is created (ADR 0035 amendment of
   * 2026-10-30): "New source", "New database", "With a new source" and
   * "New empty source" open a step in the same menu cascade, a field
   * opening on `suggest()`, your verdict under it and "Create", and pass
   * the trimmed name to `createSource` / `createDatabase` as `sourceName`
   * (the new database's first source). Enter creates when you say `'ok'`;
   * Escape leaves the field and creates nothing. A call made outside
   * those menus (the 0.61 slash entries) passes no name. Absent, the
   * entries create at once and never pass a name, as in 2.0.
   */
  sourceName?: DataSourcePickerSourceNaming;
  /**
   * Rename source `sourceId` of database `databaseId` (the view's stored
   * `sourceId`; absent, your implicit source) to `name`, trimmed and not
   * empty (issue #576, ADR 0035 amendment of 2026-11-04). "Rename source",
   * first in the view settings' "Source" list, opens a field on the current
   * name; Enter calls you once, Escape calls nothing, an unchanged name
   * calls nothing. Resolve `{ ok: true }` once renamed: the library writes
   * nothing, so update `list()` and the source's schema block title
   * yourself, and the menus follow. `{ ok: false, message }` keeps the
   * field open with `message` under it; a rejection shows a generic
   * failure. `sourceName.check`, when you give it, only warns while
   * typing: your answer here decides. Offered only for the source the view
   * reads, in the block's own database, on a writable document. Absent, the
   * source's name stays read-only, as in 2.5.
   */
  renameSource?(
    databaseId: string,
    sourceId: string | undefined,
    name: string
  ): Promise<DataSourcePickerRenameResult>;
  /**
   * Import a view of another database into `request.databaseId` (labre PRD
   * REQ-DB-2, ADR 0035 amendment of 2026-10-14): the host lets the reader
   * pick a view it may read and map its properties, then calls
   * `request.add`. Absent, "+ view" offers no import and the full page lists
   * no "Import a view".
   */
  importView?(request: DataSourcePickerImportRequest): void;
  /**
   * Keep the current view as a template, where the host keeps templates
   * (labre: the workspace's library, REQ-DB-15); a later `importView` may
   * offer it. Resolves `true` once saved. Absent, no "Save as template".
   */
  saveViewTemplate?(template: DataSourcePickerViewTemplate): Promise<boolean>;
  /**
   * A reader asked to delete a view of one of your databases (a block with
   * an `externalSourceId`, on a writable document): decide what goes with
   * it, ask what you must, then call `request.remove()`; not calling it
   * keeps the view. Called once per gesture ("Delete" in the view's tab
   * menu or its settings), never for a deleted block, an undo, a redo or a
   * remote change. Absent, the view is removed at once, as in 1.0.
   */
  deleteView?(request: DataSourcePickerViewDeletion): void;
  /**
   * A reader is about to place the view of one of your existing sources
   * in a document (ADR 0035 amendment of 2026-11-22, issue #701): placing
   * it gives the document's audience a path to the source. Announce it,
   * ask what you must, then call `request.place()`; not calling it places
   * nothing and writes nothing. Called once per gesture, before anything is
   * written, on a writable document (`request.gesture` says which); never
   * for an undo, a redo, a paste, a template, a remote change, or a source
   * the gesture created (`createSource`, `createDatabase`). Absent, the
   * view is placed at once, as in 4.1.
   */
  placeView?(request: DataSourcePickerViewPlacement): void;
  /**
   * The action under "No view" for one of your database blocks (issue
   * #707, ADR 0035 amendment of 2026-11-24), as a signal: answer `null` to
   * keep the library's own, an action to draw yours in its place ("New
   * view" included: yours wins). Flip the signal when you learn what to
   * offer (after a server read) and the empty state follows, without a
   * remount. Read when the block's data source is built, for a block with
   * an `externalSourceId`; MUST return synchronously and MUST NOT throw (a
   * throw reads as `null`). Never drawn on a read-only document; the
   * status ("No view") stays the library's and the one live region.
   * Absent, the empty state is 4.1's.
   */
  noViewAction?(
    block: DataSourcePickerBlockRef
  ): ReadonlySignal<DataSourcePickerNoViewAction | null>;
  /**
   * The actions under a view of one of your databases whose source cannot
   * be drawn now (issue #758, ADR 0035 amendment of 2026-12-09), as a
   * signal: `null` keeps the library's state ("Connect a source" for a
   * missing source under `requireSource`, the bare status otherwise); an
   * answer draws your hint and buttons under the same status, which stays
   * the library's and the one live region. Read when such a view is drawn
   * or switches source; MUST return synchronously and MUST NOT throw (a
   * throw reads as `null`). Flip the signal when you learn more (after a
   * server read). Never drawn on a read-only document. A `pick` or a
   * `create` is one undo step; the notice itself writes nothing. Absent:
   * 4.10's notices.
   */
  unreadableViewAction?(
    view: DataSourcePickerUnreadableView
  ): ReadonlySignal<DataSourcePickerUnreadableViewActions | null>;
  /**
   * An undo (`'undo'`: the view is back) or a redo (`'redo'`: it is gone
   * again) of a removal made by `request.remove()`, on this client. Never
   * for a remote change. Nothing to confirm: it already happened.
   */
  viewHistory?(view: DataSourcePickerViewRef, step: 'undo' | 'redo'): void;
  /**
   * What you lock on source `sourceId` of database `databaseId` (the
   * view's stored `sourceId`; absent, your implicit source), as a signal:
   * flip it and every open view of that source follows, without a reload.
   * Read when a view of one of your databases (a block with an
   * `externalSourceId`) is drawn or switches source. MUST return
   * synchronously and MUST NOT throw; a throw reads as nothing locked.
   * Absent, nothing is locked, as in 1.1 (ADR 0035 amendment of
   * 2026-10-29).
   */
  sourcePolicy?(
    databaseId: string,
    sourceId: string | undefined
  ): ReadonlySignal<DataSourcePickerSourcePolicy>;
  /**
   * A view may read a source of ANOTHER database (ADR 0035 amendment of
   * 2026-10-30): a live reference, the rows staying in that database. With
   * `true`, the view settings' "Source" and "+ view" list the sources of
   * every database `list()` returns, this block's first (in your order),
   * then the others by name, each labelled with its database's title; a
   * pick of another database's source stores that database on the view
   * (`databaseId`), and your `DatabaseDataSourceProvider`'s resolver
   * receives it as its second argument. Every call keyed by a database
   * (`sourcePolicy`, `deleteView`, `importView`, the properties panel's
   * request) then names the VIEW's database. Absent or `false`: the lists
   * stay on this block's database, as in 2.3, and a view stored with
   * another database's `databaseId` reads as "Source not found".
   */
  crossDatabaseViews?: boolean;
}

export const DataSourcePickerProvider =
  createIdentifier<DataSourcePickerService>('LabreDataSourcePicker');

/**
 * Host seam: the host's databases and sources, or `null` to say it has none.
 *
 * Absent or `null`: no "Linked view of a database" entry, "+ view" offers
 * only the sources the block already shows, and the slash entries create a
 * native inline database as in 0.48. With a service but no `createDatabase`,
 * no entry creates a database at all.
 *
 * `di.override`, so a later registration wins and registering twice never
 * throws at boot.
 */
export function DataSourcePickerExtension(
  service: DataSourcePickerService | null
): ExtensionType {
  return {
    setup: di => {
      // `null` rides through on purpose: `getOptional` then reports no
      // picker, which is the whole "0.48 entries" story.
      di.override(
        DataSourcePickerProvider,
        () => service as DataSourcePickerService
      );
    },
  };
}
