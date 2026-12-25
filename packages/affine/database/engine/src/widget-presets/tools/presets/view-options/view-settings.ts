import {
  menu,
  type MenuButtonData,
  type MenuConfig,
  type MenuOptions,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import {
  CenterPeekIcon,
  ExpandFullIcon,
  RightSidebarIcon,
} from '@blocksuite/icons/lit';
import type { DatabaseViewOpenIn } from '@labre/affine-model';
import type { ChromeWording } from '@labre/affine-shared/services';
import { html, type TemplateResult } from 'lit';
import { styleMap } from '@labre/global/lit';

import { popPropertiesSetting } from '../../../../core/common/properties.js';
import { filterTraitKey } from '../../../../core/filter/trait.js';
import {
  popGroupSetting,
  popSelectGroupByProperty,
} from '../../../../core/group-by/setting.js';
import { groupTraitKey } from '../../../../core/group-by/trait.js';
import {
  type DataViewUILogicBase,
  renderUniLit,
} from '../../../../core/index.js';
import type { Wording } from '../../../../core/utils/wording.js';
import {
  rowsArePages,
  viewOpenIn,
  viewOpenInSet,
} from '../../../../core/view/open-in.js';
import { viewPresetName } from '../../../../core/view/default-name.js';
import { createBoardProperty } from '../../../../core/view-manager/board-property.js';
import { PropertiesPanelOpenerKey } from '../../../../core/view-manager/properties-panel-opener.js';
import {
  DATA_VIEW_LAYOUT,
  DATA_VIEW_OPEN_IN,
  DATA_VIEW_OPEN_IN_CENTER,
  DATA_VIEW_OPEN_IN_FULL,
  DATA_VIEW_OPEN_IN_SIDE,
} from '../../../../translations.js';
import type { KanbanViewData } from '../../../../view-presets/kanban/define.js';
import { popColorRules } from './color-rules-menu.js';
import {
  layoutPickerItemStyle,
  layoutPickerLabelStyle,
  layoutPickerRowStyle,
  layoutPickerTileStyle,
} from './layout-picker-css.js';

/**
 * The settings of a view that a menu entry opens on its own (labre PRD
 * REQ-DB-10: the "This view" section of a host's header menu lists them for
 * the full page of a database). The view settings menu (`popViewOptions`)
 * opens the very same functions from its entries, so a host's entry and the
 * library's own menu are one code path: same menus, same writes, same
 * "back" to the view settings. Open: a later minor may add a key.
 */
export type ViewSettingKey =
  | 'layout'
  | 'properties'
  | 'group'
  | 'open-in'
  | 'color-rules';

/**
 * What a preset's logic may declare about its view settings, read
 * structurally so a preset without it changes nothing (the chart's,
 * `chart-view.ts`): the settings it draws nothing with, never offered, and
 * entries of its own, drawn after "Layout".
 */
export type PresetViewSettings = {
  readonly unusedSettings?: readonly ViewSettingKey[];
  viewSettingItems?(
    target: PopupTarget,
    reopen: () => void,
    wording: Wording
  ): MenuConfig[];
};

/** Whether the view's preset draws anything with `key`. */
export function presetUses(
  dataViewLogic: DataViewUILogicBase,
  key: ViewSettingKey
): boolean {
  return !(dataViewLogic as PresetViewSettings).unusedSettings?.includes(key);
}

/** The three places a row's page opens, in the stored order (ADR 0035 §8). */
const OPEN_IN_CHOICES: readonly {
  mode: DatabaseViewOpenIn;
  wording: ChromeWording;
  icon: () => TemplateResult;
}[] = [
  { mode: 'side', wording: DATA_VIEW_OPEN_IN_SIDE, icon: RightSidebarIcon },
  { mode: 'center', wording: DATA_VIEW_OPEN_IN_CENTER, icon: CenterPeekIcon },
  { mode: 'full', wording: DATA_VIEW_OPEN_IN_FULL, icon: ExpandFullIcon },
];

/**
 * Whether the current view offers `key`: grouping needs the group trait,
 * "Open pages in" a source whose rows are pages (B8), conditional colours
 * the filter trait, whose conditions a rule is made of (ADR 0036). A
 * read-only or fallback view offers nothing: its settings menu is not drawn
 * either.
 */
export function viewSettingAvailable(
  dataViewLogic: DataViewUILogicBase,
  key: ViewSettingKey
): boolean {
  const view = dataViewLogic.view;
  if (view.readonly$.value || view.shownAsFallback$.value) return false;
  if (!presetUses(dataViewLogic, key)) return false;
  switch (key) {
    case 'group':
      return !!view.traitGet(groupTraitKey);
    case 'open-in':
      return rowsArePages(view.manager.dataSource);
    case 'color-rules':
      return !!view.traitGet(filterTraitKey);
    case 'layout':
    case 'properties':
      return true;
  }
}

/** The current "Open pages in" choice, with its wording, for a postfix. */
export function openInCurrent(dataViewLogic: DataViewUILogicBase) {
  const view = dataViewLogic.view;
  const current = viewOpenIn(view.manager.dataSource.viewDataGet(view.id));
  return OPEN_IN_CHOICES.find(choice => choice.mode === current);
}

/**
 * "Open pages in" (B8, PRD REQ-DB-11) as menu options: a view setting shared
 * by everyone, written on the pick alone.
 */
export function openInOptions(
  dataViewLogic: DataViewUILogicBase,
  reopen: () => void,
  wording: Wording
): MenuOptions {
  const view = dataViewLogic.view;
  const current = openInCurrent(dataViewLogic)?.mode;
  return {
    title: { text: wording(DATA_VIEW_OPEN_IN) },
    items: OPEN_IN_CHOICES.map(choice =>
      menu.action({
        name: wording(choice.wording),
        prefix: choice.icon(),
        isSelected: choice.mode === current,
        select: () => {
          viewOpenInSet(view, choice.mode);
          reopen();
        },
      })
    ),
  };
}

function popLayout(
  target: PopupTarget,
  dataViewLogic: DataViewUILogicBase,
  reopen: () => void,
  wording: Wording
) {
  const view = dataViewLogic.view;
  const viewTypes = view.manager.viewMetas.map<MenuConfig>(meta => {
    const name = viewPresetName(meta, wording);
    return menu => {
      if (!menu.search(name)) {
        return;
      }
      const isSelected = meta.type === view.manager.currentView$.value?.type;
      const iconStyle = styleMap({
        fontSize: '24px',
        color: isSelected
          ? 'var(--affine-text-emphasis-color)'
          : 'var(--affine-icon-secondary)',
      });
      const textStyle = styleMap({
        fontSize: '14px',
        lineHeight: '22px',
        color: isSelected
          ? 'var(--affine-text-emphasis-color)'
          : 'var(--affine-text-secondary-color)',
      });
      const data: MenuButtonData = {
        content: () => html`
          <div class="${layoutPickerTileStyle}">
            <div style="${iconStyle}">${renderUniLit(meta.renderer.icon)}</div>
            <div class="${layoutPickerLabelStyle}" style="${textStyle}">
              ${name}
            </div>
          </div>
        `,
        select: () => {
          const id = view.manager.currentViewId$.value;
          // Re-picking the current layout would reset the view to the
          // defaults of its own type, dropping widths and filters.
          if (!id || meta.type === view.type) {
            return;
          }
          dataViewLogic.eventTrace('DatabaseViewTypeChanged', {
            fromViewType: view.type,
            toViewType: meta.type,
          });
          const { dataSource } = view.manager;
          // A grouping the view already has goes on to the board.
          const grouping =
            meta.type === 'kanban' &&
            !(dataSource.viewDataGet(id) as Partial<KanbanViewData>).groupBy
              ? createBoardProperty(dataSource, wording)
              : undefined;
          view.manager.viewChangeType(id, meta.type);
          if (grouping) dataSource.viewDataUpdate(id, () => grouping);
          dataViewLogic.clearSelection();
        },
        class: {},
      };
      return html` <affine-menu-button
        class="${layoutPickerItemStyle}"
        .data="${data}"
        .menu="${menu}"
      ></affine-menu-button>`;
    };
  });
  popMenu(target, {
    options: {
      title: {
        onBack: reopen,
        text: wording(DATA_VIEW_LAYOUT),
      },
      items: [
        menu => {
          const result = menu.renderItems(viewTypes);
          if (result.length) {
            return html` <div
              class="${layoutPickerRowStyle}"
              data-testid="dv-layout-picker"
            >
              ${result}
            </div>`;
          }
          return html``;
        },
      ],
    },
  });
}

/**
 * Open the menu of one view setting, anchored on `target`. `reopen` is the
 * menus' "back" (the view settings menu). A setting the view does not offer
 * opens nothing.
 */
export function popViewSetting(
  target: PopupTarget,
  dataViewLogic: DataViewUILogicBase,
  key: ViewSettingKey,
  reopen: () => void,
  wording: Wording
): void {
  if (!viewSettingAvailable(dataViewLogic, key)) return;
  openViewSetting(target, dataViewLogic, key, reopen, wording);
}

/**
 * The entries of the view settings menu: the same openers, without the
 * availability check, since that menu decides itself which entries it draws.
 */
export function openViewSetting(
  target: PopupTarget,
  dataViewLogic: DataViewUILogicBase,
  key: ViewSettingKey,
  reopen: () => void,
  wording: Wording
): void {
  const view = dataViewLogic.view;
  switch (key) {
    case 'layout':
      popLayout(target, dataViewLogic, reopen, wording);
      return;
    case 'properties': {
      const openPanel = view.serviceGet(PropertiesPanelOpenerKey);
      if (openPanel) {
        openPanel(view.id);
        return;
      }
      popPropertiesSetting(target, { view, onBack: reopen, wording });
      return;
    }
    case 'group': {
      const groupTrait = view.traitGet(groupTraitKey);
      if (!groupTrait) return;
      if (!groupTrait.property$.value) {
        popSelectGroupByProperty(target, groupTrait, {
          onSelect: () => popGroupSetting(target, groupTrait, reopen, wording),
          onBack: reopen,
        });
      } else {
        popGroupSetting(target, groupTrait, reopen, wording);
      }
      return;
    }
    case 'open-in':
      popMenu(target, {
        options: openInOptions(dataViewLogic, reopen, wording),
      });
      return;
    case 'color-rules':
      popColorRules(target, dataViewLogic, reopen, wording);
      return;
  }
}
