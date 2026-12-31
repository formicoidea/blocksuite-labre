import {
  menu,
  popFilterableSimpleMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import { OPEN_LABEL } from '@labre/affine-components/translations';
import { TOOLBAR_DELETE } from '@labre/affine-shared/services';
import { DeleteIcon, ExpandFullIcon } from '@blocksuite/icons/lit';

import type { SingleView } from '../../../core/index.js';
import { deleteRowsAsked } from '../../../core/utils/delete-rows.js';
import { englishWording, type Wording } from '../../../core/utils/wording.js';
import { discussRowAction } from '../../../core/view/discuss-row.js';
import { openRowEntries } from '../../../core/view/open-row-modes.js';
import type { MobileTableViewUILogic } from './table-view-ui-logic.js';

/** A row's menu on a phone, opened by a long press on the row. */
export const popMobileRowMenu = (
  target: PopupTarget,
  rowId: string,
  tableViewLogic: MobileTableViewUILogic,
  view: SingleView,
  wording: Wording = englishWording
) => {
  popFilterableSimpleMenu(target, [
    menu.group({
      items: [
        ...openRowEntries(
          tableViewLogic.root,
          view,
          rowId,
          menu.action({
            name: wording(OPEN_LABEL),
            prefix: ExpandFullIcon(),
            select: () => {
              tableViewLogic.root.openDetailPanel({
                view: view,
                rowId: rowId,
              });
            },
          })
        ),
        discussRowAction(tableViewLogic.root, view, rowId, wording),
      ],
    }),
    menu.group({
      name: '',
      items: [
        menu.action({
          name: wording(TOOLBAR_DELETE),
          hide: () => view.rowsDeleteLocked$.value,
          class: { 'delete-item': true },
          prefix: DeleteIcon(),
          select: () => {
            deleteRowsAsked(view, [rowId]);
            tableViewLogic.ui$.value?.requestUpdate();
          },
        }),
      ],
    }),
  ]);
};
