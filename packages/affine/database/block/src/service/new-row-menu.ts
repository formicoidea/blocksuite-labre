import type { DataSource } from '@labre/affine-database-engine';
import { createIdentifier } from '@labre/global/di';
import type { ExtensionType } from '@labre/store';

/**
 * What a database asks the host to open beside its "New" button (ADR 0035
 * amendment of 2026-10-14, labre PRD REQ-DB-6, 14 and 15):
 *
 * - `anchor`: the chevron the menu hangs from, reachable with Tab and
 *   opened with Enter or Space (#678). If it matched `:focus-visible` when
 *   the menu opened (opened from the keyboard), give it the focus back when
 *   the menu closes, Escape included, as the toolbar's own menus do; if not
 *   (opened with the pointer), do not focus it: it would hold the keys a
 *   selected cell expects;
 * - `blockId`: the `affine:database` block that hosts the view, so the host
 *   can tell a base's own page from an inline view of it;
 * - `viewId`: the view the gesture came from;
 * - `newReading`: present when the view tracks its source over time and the
 *   viewer may add a reading (labre PRD lot J). Draw it as one entry of the
 *   menu, named `label` (resolved by the library), and call `open()` when it
 *   is chosen, after the menu has closed: the library opens « New reading »
 *   under `anchor`. Absent, the menu has nothing to add for it; the series
 *   capsule's own menu offers it in every view.
 *
 * Only widens: a new field is optional.
 */
export interface DatabaseNewRowMenuRequest {
  anchor: HTMLElement;
  blockId: string;
  viewId: string;
  /** The source of this mount, even when the same view is mounted twice. */
  dataSource?: DataSource;
  newReading?: { readonly label: string; open(): void };
}

/**
 * The host's menu of ways to add a row (its templates, a default to pick):
 * the library draws the chevron and asks, the host draws the menu and does
 * the work. The main part of "New" never reaches it: it adds a row through
 * the source's `rowAdd`, as without the seam, which is where a host applies
 * its default template.
 */
export interface DatabaseNewRowMenuService {
  open(request: DatabaseNewRowMenuRequest): void;
  /**
   * Whether this block and view have a menu to open (a base's own page
   * does, an inline table of it may not). Asked each time "New" renders, so
   * the answer may change; answer from what you already hold, it runs on
   * every render. Absent, every view has one, as in the first release of
   * the seam. `false` draws the single "New" of 0.48.
   */
  canOpen?(request: DatabaseNewRowMenuTarget): boolean;
}

/** Which "New" asks: the request without its anchor, not drawn yet. */
export type DatabaseNewRowMenuTarget = Omit<
  DatabaseNewRowMenuRequest,
  'anchor' | 'newReading' | 'dataSource'
>;

export const DatabaseNewRowMenuProvider =
  createIdentifier<DatabaseNewRowMenuService>('LabreDatabaseNewRowMenu');

/**
 * Host seam: the host opens a menu beside every view's "New", or `null` to
 * say it does not.
 *
 * Absent or `null`, "New" is the single button of 0.48 in every view (table,
 * kanban, gallery, list) and on the full page: no chevron.
 *
 * `di.override`, so a later registration wins and registering twice never
 * throws at boot.
 */
export function DatabaseNewRowMenuExtension(
  service: DatabaseNewRowMenuService | null
): ExtensionType {
  return {
    setup: di => {
      // `null` rides through on purpose: `getOptional` then reports no menu
      // and "New" draws no chevron.
      di.override(
        DatabaseNewRowMenuProvider,
        () => service as DatabaseNewRowMenuService
      );
    },
  };
}
