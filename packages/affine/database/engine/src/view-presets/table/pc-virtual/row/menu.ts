import {
  menu,
  popFilterableSimpleMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import {
  CopyIcon,
  DeleteIcon,
  ExpandFullIcon,
  MoveLeftIcon,
  MoveRightIcon,
} from '@blocksuite/icons/lit';
import { html } from 'lit';

import { TableViewRowSelection } from '../../selection';
import type { TableSelectionController } from '../controller/selection';
import type { VirtualTableViewUILogic } from '../table-view-ui-logic';
import { deleteRowsAsked } from '../../../../core/utils/delete-rows.js';
import {
  DATA_VIEW_ROWS_DELETE,
  DATA_VIEW_ROW_EXPAND,
  DATA_VIEW_ROW_INSERT_BEFORE,
  DATA_VIEW_ROW_INSERT_AFTER,
  DATA_VIEW_ROW_DELETE,
} from '../../../../translations.js';
import { TOOLBAR_COPY } from '@labre/affine-shared/services';
import { wordingFrom } from '../../../../core/utils/wording.js';
import { discussRowAction } from '../../../../core/view/discuss-row.js';
import { openRowEntries } from '../../../../core/view/open-row-modes.js';

export const openDetail = (
  tableViewLogic: VirtualTableViewUILogic,
  rowId: string,
  selection: TableSelectionController
) => {
  const old = selection.selection;
  selection.selection = undefined;
  tableViewLogic.root.openDetailPanel({
    view: tableViewLogic.view,
    rowId: rowId,
    onClose: () => {
      selection.selection = old;
    },
  });
};

export const popRowMenu = (
  tableViewLogic: VirtualTableViewUILogic,
  ele: PopupTarget,
  selectionController: TableSelectionController
) => {
  const selection = selectionController.selection;
  if (!TableViewRowSelection.is(selection)) {
    return;
  }
  if (selection.rows.length > 1) {
    const rows = TableViewRowSelection.rowsIds(selection);
    popFilterableSimpleMenu(ele, [
      menu.group({
        name: '',
        items: [
          menu.action({
            name: wordingFrom(ele.element)(TOOLBAR_COPY),
            prefix: html` <div
              style="transform: rotate(90deg);display:flex;align-items:center;"
            >
              ${CopyIcon()}
            </div>`,
            select: () => {
              tableViewLogic.clipboardController.copy();
            },
          }),
        ],
      }),
      menu.group({
        name: '',
        items: [
          menu.action({
            name: wordingFrom(ele.element)(DATA_VIEW_ROWS_DELETE),
            hide: () => selectionController.view.rowsDeleteLocked$.value,
            class: {
              'delete-item': true,
            },
            prefix: DeleteIcon(),
            select: () => {
              deleteRowsAsked(selectionController.view, rows);
              selectionController.logic.ui$.value?.requestUpdate();
            },
          }),
        ],
      }),
    ]);
    return;
  }
  const row = selection.rows[0];
  if (!row) return;
  popFilterableSimpleMenu(ele, [
    ...openRowEntries(
      tableViewLogic.root,
      tableViewLogic.view,
      row.id,
      menu.action({
        name: wordingFrom(ele.element)(DATA_VIEW_ROW_EXPAND),
        prefix: ExpandFullIcon(),
        select: () => {
          openDetail(tableViewLogic, row.id, selectionController);
        },
      })
    ),
    discussRowAction(
      tableViewLogic.root,
      tableViewLogic.view,
      row.id,
      wordingFrom(ele.element)
    ),
    menu.group({
      name: '',
      items: [
        menu.action({
          name: wordingFrom(ele.element)(DATA_VIEW_ROW_INSERT_BEFORE),
          prefix: html` <div
            style="transform: rotate(90deg);display:flex;align-items:center;"
          >
            ${MoveLeftIcon()}
          </div>`,
          select: () => {
            selectionController.insertRowBefore(row.groupKey, row.id);
          },
        }),
        menu.action({
          name: wordingFrom(ele.element)(DATA_VIEW_ROW_INSERT_AFTER),
          prefix: html` <div
            style="transform: rotate(90deg);display:flex;align-items:center;"
          >
            ${MoveRightIcon()}
          </div>`,
          select: () => {
            selectionController.insertRowAfter(row.groupKey, row.id);
          },
        }),
      ],
    }),
    menu.group({
      items: [
        menu.action({
          name: wordingFrom(ele.element)(DATA_VIEW_ROW_DELETE),
          hide: () => selectionController.view.rowsDeleteLocked$.value,
          class: { 'delete-item': true },
          prefix: DeleteIcon(),
          select: () => {
            selectionController.deleteRow(row.id);
          },
        }),
      ],
    }),
  ]);
};
