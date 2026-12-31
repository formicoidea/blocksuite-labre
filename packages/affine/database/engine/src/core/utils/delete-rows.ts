import { runUserDeletion } from '@labre/std';

import { EditorHostKey } from '../data-source/host.js';
import type { SingleView } from '../view-manager/single-view.js';

/**
 * The deletion of rows somebody asked for: a key, a menu. The host is told
 * (blocksuite ADR 0071), which `view.rowsDelete`, that a cut and code call too,
 * never does.
 */
export function deleteRowsAsked(view: SingleView, rowIds: string[]) {
  const std = view.serviceGet?.(EditorHostKey)?.std;
  const write = () => view.rowsDelete(rowIds);
  // No editor behind a view drawn alone: nobody to tell.
  if (std) runUserDeletion(std, write);
  else write();
}
