import { menu, type MenuConfig } from '@labre/affine-components/context-menu';
import type { ViewBasicDataType } from '@labre/affine-model';
import type { BlockStdScope } from '@labre/std';
import { html } from 'lit';

import { selectOptionColorGrid } from '../../core/component/tags/color-menu.js';
import {
  changedOption,
  groupChoices,
  optionHeading,
  sectionedOptions,
} from '../../core/component/tags/option-group.js';
import { optionRename } from '../../core/component/tags/option-rename.js';
import { tagLabel } from '../../core/component/tags/tag-label.js';
import type { SelectTag } from '../../core/logical/type-presets.js';
import { isCurrentView } from '../../core/statistics/current-view.js';
import type { Wording } from '../../core/utils/say.js';
import { stdAround } from '../../core/utils/wording.js';
import type { Property } from '../../core/view-manager/property.js';
import {
  TAG_EMPTY_LIST,
  TAG_SHOW_LIST,
  TAG_UNTITLED,
} from '../../translations.js';

type MenuTarget = {
  property: Property;
  canEdit: () => boolean;
};

// A menu can outlive the column, its type or the right to edit its schema.
function editable(property: Property) {
  const { view } = property;
  return (
    !view.manager.dataSource.sourceMissing$?.value &&
    !property.workspace &&
    property.dataCanSet !== false &&
    property.nameCanSet !== false &&
    (!property.optionEdits || property.optionEdits === 'all') &&
    !view.readonly$.value &&
    !view.propertiesLocked$.value &&
    !view.shownAsFallback$.value &&
    view.manager.views$.value.includes(view.id) &&
    view.propertiesRaw$.value.some(column => column.id === property.id) &&
    !property.readonly$.value &&
    property.type$.value === 'select'
  );
}

function optionsOf(property: Property): SelectTag[] {
  const { options } = property.data$.value;
  return Array.isArray(options) ? options : [];
}

// Each submenu lives in its own panel, including on mobile. Stop rendering
// its contents immediately and close it after Lit has finished this render.
function livePanel(
  canEdit: () => boolean,
  items: (element: HTMLElement) => MenuConfig[]
): MenuConfig {
  return panel => {
    if (!canEdit()) {
      queueMicrotask(() => panel.close());
      return;
    }
    return html`${panel.renderItems(items(panel.menuElement))}`;
  };
}

function editor(
  { property, canEdit }: MenuTarget,
  id: string,
  say: Wording,
  std?: BlockStdScope
): MenuConfig[] {
  if (!canEdit()) return [];
  const option = optionsOf(property).find(tag => tag.id === id);
  if (!option) return [];

  // A blur may commit a rename just before a colour or category is picked.
  // Compare only the edited field, merging into the latest option by id.
  const baseline = { ...option };
  function write<K extends 'value' | 'color' | 'group'>(
    key: K,
    value: SelectTag[K]
  ) {
    if (!canEdit()) return;
    const options = optionsOf(property);
    const index = options.findIndex(tag => tag.id === id);
    const current = options[index];
    if (!current || current[key] !== baseline[key] || current[key] === value)
      return;
    const next = options.slice();
    next[index] = changedOption(current, { [key]: value });
    baseline[key] = value;
    property.dataUpdate(() => ({ options: next }));
  }

  const items = [
    optionRename({
      name: option.value,
      placeholder: say(TAG_UNTITLED),
      write: value => write('value', value),
    }),
    groupChoices(option.group, say, group => write('group', group)),
    ...selectOptionColorGrid({
      current: option.color,
      std,
      say,
      select: color => write('color', color),
    }),
  ];
  // Keep the draft and controls across ordinary edits. Only the editor
  // depends on this option still existing, so its siblings stay reachable.
  return [
    livePanel(
      () => canEdit() && optionsOf(property).some(tag => tag.id === id),
      () => items
    ),
  ];
}

function tagList(
  target: MenuTarget,
  say: Wording,
  std?: BlockStdScope
): MenuConfig[] {
  const options = optionsOf(target.property);
  if (!options.length)
    return [
      () =>
        html`<div class="no-results" role="status">${say(TAG_EMPTY_LIST)}</div>`,
    ];

  const items: MenuConfig[] = [];
  for (const tag of sectionedOptions(options, say)) {
    const { id, heading } = tag;
    if (heading) items.push(() => optionHeading(heading));
    const name = tagLabel(tag.value, say);
    items.push(
      menu.subMenu({
        name,
        label: () => html`<affine-multi-tag-view
          style="width: min(220px, 55vw)"
          .options=${[{ ...tag, value: name }]}
          .value=${[id]}
        ></affine-multi-tag-view>`,
        options: {
          // Submenus copy their options on open. Build just one editor, from
          // the live option, and keep its draft stable until it closes.
          get items() {
            return editor(target, id, say, std);
          },
        },
      })
    );
  }
  return items;
}

export function selectMenu({
  property,
  wording,
}: {
  property: Property;
  wording: Wording;
}): MenuConfig[] {
  // changeViewSource keeps the view id and can even reuse column and tag
  // ids. Capture scalar ids, since the stored view can be a live proxy.
  const { view } = property;
  const stored: ViewBasicDataType | undefined = view.manager.viewDataGet(
    view.id
  );
  if (!stored) return [];
  const scope = {
    viewId: view.id,
    sourceId: stored.sourceId,
    databaseId: stored.databaseId,
  };
  // Reconnecting a single-view block can move its home database without
  // changing any of the ids stored on the view.
  const databaseId = view.manager.dataSource.currentDatabaseId$?.value;
  const canEdit = () =>
    isCurrentView(view, scope) &&
    view.manager.dataSource.currentDatabaseId$?.value === databaseId &&
    editable(property);
  if (!canEdit()) return [];
  const name = wording(TAG_SHOW_LIST);
  return [
    menu.subMenu({
      name,
      testId: 'dv-select-show-list',
      options: {
        title: { text: name },
        items: [
          livePanel(canEdit, element =>
            tagList({ property, canEdit }, wording, stdAround(element))
          ),
        ],
      },
    }),
  ];
}
