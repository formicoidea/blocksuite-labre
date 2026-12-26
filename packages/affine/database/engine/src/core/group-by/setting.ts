import {
  menu,
  type MenuConfig,
  type MenuOptions,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { DeleteIcon, InvisibleIcon, ViewIcon } from '@blocksuite/icons/lit';
import { ShadowlessElement } from '@labre/std';
import { computed } from '@preact/signals-core';
import { css, html, nothing, unsafeCSS } from 'lit';
import { property, query } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import {
  DATA_VIEW_GROUP_HIDE,
  DATA_VIEW_GROUP_SHOW,
  DATA_VIEW_GROUP,
  DATA_VIEW_GROUP_BY,
  DATA_VIEW_GROUP_REMOVE,
  DATA_VIEW_GROUP_DATES_BY,
  DATA_VIEW_GROUP_ORDER,
  DATA_VIEW_GROUP_OLDEST_FIRST,
  DATA_VIEW_GROUP_NEWEST_FIRST,
  DATA_VIEW_GROUP_DATE_RELATIVE,
  DATA_VIEW_GROUP_DATE_DAY,
  DATA_VIEW_GROUP_DATE_WEEK_MON,
  DATA_VIEW_GROUP_DATE_WEEK_SUN,
  DATA_VIEW_GROUP_DATE_MONTH,
  DATA_VIEW_GROUP_DATE_YEAR,
  DATA_VIEW_GROUPS,
} from '../../translations.js';
import { KanbanSingleView } from '../../view-presets/kanban/kanban-view-manager.js';
import { dataViewCssVariable } from '../common/css-variable.js';
import { renderUniLit } from '../utils/uni-component/uni-component.js';
import { englishWording, type Wording, wordingFrom } from '../utils/wording.js';
import { dragHandler } from '../utils/wc-dnd/dnd-context.js';
import { defaultActivators } from '../utils/wc-dnd/sensors/index.js';
import {
  createSortContext,
  sortable,
} from '../utils/wc-dnd/sort/sort-context.js';
import { verticalListSortingStrategy } from '../utils/wc-dnd/sort/strategies/index.js';
import { getGroupByService } from './matcher.js';
import type { Group, GroupTrait } from './trait.js';
import type { GroupRenderProps } from './types.js';
import { type ChromeWording } from '@labre/affine-shared/services';

export class GroupSetting extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    data-view-group-setting {
      display: flex;
      flex-direction: column;
      gap: 4px;
      ${unsafeCSS(dataViewCssVariable())};
    }

    .group-item {
      display: flex;
      padding: 4px 12px;
      position: relative;
      cursor: grab;
    }

    .group-item-drag-bar {
      width: 4px;
      height: 12px;
      border-radius: 1px;
      background-color: var(--affine-border-color);
      position: absolute;
      left: 4px;
      top: 0;
      bottom: 0;
      margin: auto;
    }

    .group-item:hover .group-item-drag-bar {
      background-color: var(--affine-placeholder-color);
    }

    .group-item-visibility {
      display: flex;
      flex-shrink: 0;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      margin-left: auto;
      padding: 0;
      border: none;
      border-radius: 4px;
      background: transparent;
      color: var(--affine-icon-color);
      cursor: pointer;
    }

    .group-item-visibility svg {
      width: 16px;
      height: 16px;
    }

    .group-item-visibility:hover {
      background-color: var(--affine-hover-color);
    }

    @media (pointer: coarse) {
      .group-item {
        align-items: center;
        min-height: 44px;
      }

      .group-item-visibility {
        width: 44px;
        height: 44px;
      }
    }
  `;

  @property({ attribute: false })
  accessor groupTrait!: GroupTrait;

  /** Resolved by the menu's opener: a popup renders outside the host. */
  @property({ attribute: false })
  accessor wording: Wording = englishWording;

  /**
   * The eye of a group (B8): hide it from the view for everyone, or show it
   * again. A hidden group keeps its row here, in its place in the order.
   */
  private renderVisibility(group: Group) {
    const trait = this.groupTrait;
    if (!trait.groupsCanHide || trait.view.readonly$.value) return nothing;
    const hidden = trait.hiddenGroups$.value.includes(group);
    const label = this.wording(
      hidden ? DATA_VIEW_GROUP_SHOW : DATA_VIEW_GROUP_HIDE
    );
    return html`<button
      class="group-item-visibility"
      data-testid="dv-group-visibility"
      aria-label="${label}"
      title="${label}"
      aria-pressed="${hidden ? 'true' : 'false'}"
      @pointerdown="${(event: PointerEvent) => event.stopPropagation()}"
      @click="${() => trait.groupHideSet(group.key, !hidden)}"
    >
      ${hidden ? InvisibleIcon() : ViewIcon()}
    </button>`;
  }

  groups$ = computed(() => {
    return this.groupTrait.groupsDataList$.value;
  });

  sortContext = createSortContext({
    activators: defaultActivators,
    container: this,
    onDragEnd: evt => {
      const over = evt.over;
      const activeId = evt.active.id;
      const groups = this.groups$.value;
      if (over && over.id !== activeId && groups) {
        const activeIndex = groups.findIndex(data => data?.key === activeId);
        const overIndex = groups.findIndex(data => data?.key === over.id);

        this.groupTrait.moveGroupTo(
          activeId,
          activeIndex > overIndex
            ? {
                before: true,
                id: over.id,
              }
            : {
                before: false,
                id: over.id,
              }
        );
      }
    },
    modifiers: [
      ({ transform }) => {
        return {
          ...transform,
          x: 0,
        };
      },
    ],
    items: computed(() => {
      return (
        this.groupTrait.groupsDataList$.value?.map(
          v => v?.key ?? 'default key'
        ) ?? []
      );
    }),
    strategy: verticalListSortingStrategy,
  });

  override connectedCallback() {
    super.connectedCallback();
    this._disposables.addFromEvent(this, 'pointerdown', e => {
      e.stopPropagation();
    });
  }

  protected override render(): unknown {
    const groups = this.groupTrait.groupsDataList$.value;
    if (!groups) {
      return;
    }
    return html`
      <div style="padding: 7px 0;">
        <div
          style="padding: 0 4px; font-size: 12px;color: var(--affine-text-secondary-color);line-height: 20px;"
        >
          ${this.wording(DATA_VIEW_GROUPS)}
        </div>
        <div></div>
      </div>
      <div
        style="display:flex;flex-direction: column;gap: 4px;"
        class="group-sort-setting"
      >
        ${repeat(
          groups,
          group => group?.key ?? 'default key',
          group => {
            const type = group.property.dataType$.value;
            if (!type) return;
            const props: GroupRenderProps = {
              group,
              readonly: true,
            };
            return html` <div
              ${sortable(group.key)}
              ${dragHandler(group.key)}
              class="dv-hover dv-round-4 group-item"
            >
              <div class="group-item-drag-bar"></div>
              <div
                style="padding: 0 4px;position:relative;pointer-events: none;max-width: 330px"
              >
                ${renderUniLit(group.view, props)}
                <div
                  style="position:absolute;left: 0;top: 0;right: 0;bottom: 0;"
                ></div>
              </div>
              ${this.renderVisibility(group)}
            </div>`;
          }
        )}
      </div>
    `;
  }

  @query('.group-sort-setting')
  accessor groupContainer!: HTMLElement;
}

/**
 * The grains a date property can be read at, in the order the picker offers
 * them. Keys match the group-by config names registered in `define.ts`.
 */
const dateGroupModes: { name: string; label: ChromeWording }[] = [
  { name: 'date-relative', label: DATA_VIEW_GROUP_DATE_RELATIVE },
  { name: 'date-day', label: DATA_VIEW_GROUP_DATE_DAY },
  { name: 'date-week-mon', label: DATA_VIEW_GROUP_DATE_WEEK_MON },
  { name: 'date-week-sun', label: DATA_VIEW_GROUP_DATE_WEEK_SUN },
  { name: 'date-month', label: DATA_VIEW_GROUP_DATE_MONTH },
  { name: 'date-year', label: DATA_VIEW_GROUP_DATE_YEAR },
];

const dateGroupModeLabel = (wording: Wording, name: string | undefined) => {
  const mode = dateGroupModes.find(mode => mode.name === name);
  return mode ? wording(mode.label) : '';
};

const dateGroupSettingItems = (
  group: GroupTrait,
  reopen: () => void,
  wording: Wording
): MenuConfig[] => [
  menu.subMenu({
    name: wording(DATA_VIEW_GROUP_DATES_BY),
    postfix: html`
      <div
        style="font-size: 12px;line-height: 20px;color: var(--affine-text-secondary-color);margin-right: 4px;margin-left: 8px;"
      >
        ${dateGroupModeLabel(wording, group.groupInfo$.value?.config.name)}
      </div>
    `,
    options: {
      title: { text: wording(DATA_VIEW_GROUP_DATES_BY) },
      items: dateGroupModes.map<MenuConfig>(mode =>
        menu.action({
          name: wording(mode.label),
          isSelected: group.groupInfo$.value?.config.name === mode.name,
          select: () => {
            group.changeGroupMode(mode.name);
            reopen();
          },
        })
      ),
    },
  }),
  menu.subMenu({
    name: wording(DATA_VIEW_GROUP_ORDER),
    postfix: html`
      <div
        style="font-size: 12px;line-height: 20px;color: var(--affine-text-secondary-color);margin-right: 4px;margin-left: 8px;"
      >
        ${wording(
          group.sortAsc$.value
            ? DATA_VIEW_GROUP_OLDEST_FIRST
            : DATA_VIEW_GROUP_NEWEST_FIRST
        )}
      </div>
    `,
    options: {
      title: { text: wording(DATA_VIEW_GROUP_ORDER) },
      items: [
        menu.action({
          name: wording(DATA_VIEW_GROUP_OLDEST_FIRST),
          isSelected: group.sortAsc$.value,
          select: () => {
            group.setDateSortOrder(true);
            reopen();
          },
        }),
        menu.action({
          name: wording(DATA_VIEW_GROUP_NEWEST_FIRST),
          isSelected: !group.sortAsc$.value,
          select: () => {
            group.setDateSortOrder(false);
            reopen();
          },
        }),
      ],
    },
  }),
];

export const selectGroupByProperty = (
  group: GroupTrait,
  ops?: {
    onSelect?: (id?: string) => void;
    onClose?: () => void;
    onBack?: () => void;
    /** The opener's words; English without it. */
    wording?: Wording;
  }
): MenuOptions => {
  const view = group.view;
  const wording = ops?.wording ?? englishWording;
  return {
    onClose: ops?.onClose,
    title: {
      text: wording(DATA_VIEW_GROUP_BY),
      onBack: ops?.onBack,
    },
    items: [
      menu.group({
        items: view.propertiesRaw$.value
          .filter(property => {
            if (property.workspace || property.type$.value === 'title') {
              return false;
            }
            const dataType = property.dataType$.value;
            if (!dataType) {
              return false;
            }
            const groupByService = getGroupByService(view.manager.dataSource);
            return !!groupByService?.matcher.match(dataType);
          })
          .map<MenuConfig>(property => {
            return menu.action({
              name: property.name$.value,
              isSelected: group.property$.value?.id === property.id,
              prefix: html` <uni-lit .uni="${property.icon}"></uni-lit>`,
              select: () => {
                group.changeGroup(property.id);
                ops?.onSelect?.(property.id);
              },
            });
          }),
      }),
      menu.group({
        items: [
          menu.action({
            prefix: DeleteIcon(),
            hide: () =>
              view instanceof KanbanSingleView || group.property$.value == null,
            class: { 'delete-item': true },
            name: wording(DATA_VIEW_GROUP_REMOVE),
            select: () => {
              group.changeGroup(undefined);
              ops?.onSelect?.();
            },
          }),
        ],
      }),
    ],
  };
};
export const popSelectGroupByProperty = (
  target: PopupTarget,
  group: GroupTrait,
  ops?: {
    onSelect?: () => void;
    onClose?: () => void;
    onBack?: () => void;
  }
) => {
  popMenu(target, {
    options: selectGroupByProperty(group, {
      ...ops,
      wording: wordingFrom(target.element),
    }),
  });
};
export const popGroupSetting = (
  target: PopupTarget,
  group: GroupTrait,
  onBack: () => void,
  wording?: Wording
) => {
  const view = group.view;
  const groupProperty = group.property$.value;
  if (groupProperty == null) {
    return;
  }
  const type = groupProperty.type$.value;
  if (!type) {
    return;
  }
  const icon = groupProperty.icon;
  const say = wording ?? englishWording;
  const menuHandler = popMenu(target, {
    options: {
      title: {
        text: say(DATA_VIEW_GROUP),
        onBack: onBack,
      },
      items: [
        menu.group({
          items: [
            menu.subMenu({
              name: say(DATA_VIEW_GROUP_BY),
              postfix: html`
                <div
                  style="display:flex;align-items:center;gap: 4px;font-size: 12px;line-height: 20px;color: var(--affine-text-secondary-color);margin-right: 4px;margin-left: 8px;"
                  class="dv-icon-16"
                >
                  ${renderUniLit(icon, {})} ${groupProperty.name$.value}
                </div>
              `,
              label: () => html`
                <div style="color: var(--affine-text-secondary-color);">
                  ${say(DATA_VIEW_GROUP_BY)}
                </div>
              `,
              options: selectGroupByProperty(group, {
                wording: say,
                onSelect: () => {
                  menuHandler.close();
                  popGroupSetting(target, group, onBack, wording);
                },
              }),
            }),
          ],
        }),
        menu.group({
          items: group.isDateGroup$.value
            ? dateGroupSettingItems(
                group,
                () => {
                  menuHandler.close();
                  popGroupSetting(target, group, onBack, wording);
                },
                say
              )
            : [],
        }),
        menu.group({
          // A date grouping has no manual group order: its groups are derived
          // from the dates themselves and read chronologically.
          items: group.isDateGroup$.value
            ? []
            : [
                menu =>
                  html` <data-view-group-setting
                    @mouseenter="${() => menu.closeSubMenu()}"
                    .groupTrait="${group}"
                    .wording="${wording ?? englishWording}"
                    .columnId="${groupProperty.id}"
                  ></data-view-group-setting>`,
              ],
        }),
        menu.group({
          items: [
            menu.action({
              name: say(DATA_VIEW_GROUP_REMOVE),
              prefix: DeleteIcon(),
              class: { 'delete-item': true },
              // Every layout but the kanban, which is a grouping (B8).
              hide: () => view instanceof KanbanSingleView,
              select: () => {
                group.changeGroup(undefined);
              },
            }),
          ],
        }),
      ],
    },
  });
};
