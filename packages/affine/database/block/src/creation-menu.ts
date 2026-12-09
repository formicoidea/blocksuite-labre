import { createIdentifier } from '@labre/global/di';
import type { BlockStdScope } from '@labre/std';
import type { ExtensionType } from '@labre/store';

/** What "Table View" / "Kanban View" hand the menu once the block is drawn. */
export interface DatabaseCreationRequest {
  std: BlockStdScope;
  /** The native database the entry just inserted, still with no row. */
  blockId: string;
  /** The block's element, to hang the menu from. */
  anchor: HTMLElement;
  /**
   * The view to connect, when the block already has a source the host no
   * longer resolves ("Connect a source" of its empty view, ADR 0035
   * amendment of 2026-10-29). Absent: the block's first view.
   */
  viewId?: string;
  /**
   * One part of the popover only, for the host's actions under an
   * unreadable view (issue #758, ADR 0035 amendment of 2026-12-09):
   * `'pick'`, the list of the host's existing sources, re-pointing
   * `viewId` through `placeView` (`'connect'`); `'create'`, the naming
   * step, then `createSource` in the block's database (never
   * `createDatabase`), re-pointing `viewId` to the new source. Absent: the
   * whole popover.
   */
  offer?: 'pick' | 'create';
  /**
   * The control Enter or Space opened the menu from (`keyboardOpener`):
   * the focus goes back to it when the menu closes. Absent (a click), the
   * focus is not moved.
   */
  opener?: HTMLElement;
}

/**
 * What a database creation entry opens over the block it just inserted
 * (ADR 0035 §5, amendment of 2026-10-28): the `core-database` bundle
 * registers one from its tooling extension to offer the host's sources in a
 * popover. Like `AddViewMenuIdentifier` (data-view), it is a registry between
 * library packages, never filled by a host, so it has no row in the seams
 * table. Read only when the host fills the data-source picker; absent, the
 * entries ask the host's `createDatabase` first, as in 0.61.
 */
export interface DatabaseCreationMenu {
  open(request: DatabaseCreationRequest): void;
}

export const DatabaseCreationMenuIdentifier =
  createIdentifier<DatabaseCreationMenu>('AffineDatabaseCreationMenu');

export function DatabaseCreationMenuExtension(
  menu: DatabaseCreationMenu
): ExtensionType {
  return {
    setup: di => {
      di.override(DatabaseCreationMenuIdentifier, () => menu);
    },
  };
}
