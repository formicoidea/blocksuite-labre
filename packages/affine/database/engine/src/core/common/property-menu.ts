import {
  menu,
  type MenuConfig,
  popMenu,
  type PopupTarget,
} from '@labre/affine-components/context-menu';
import {
  DATE_MODE_MENU,
  DATE_MODE_NONE,
  DATE_MODE_WORDINGS,
  TOOLBAR_DELETE,
  TOOLBAR_DUPLICATE,
} from '@labre/affine-shared/services';
import {
  DATE_MODES,
  type DateMode,
  type InsertToPosition,
  readDateMode,
} from '@labre/affine-shared/utils';
import { DeleteIcon, DuplicateIcon, ViewIcon } from '@blocksuite/icons/lit';
import { autoPlacement, offset, shift } from '@floating-ui/dom';
import { html } from 'lit/static-html.js';

import {
  DATA_VIEW_WORKSPACE,
  DATA_VIEW_WORKSPACE_PROPERTIES,
  DATA_VIEW_PROPERTIES_LOCKED,
  DATA_VIEW_PROPERTY_HIDE_IN_VIEW,
  DATA_VIEW_PROPERTY_NAME,
  DATA_VIEW_PROPERTY_TYPE,
  DATA_VIEW_PROPERTY_TYPE_ENTRY,
} from '../../translations.js';
import { renderUniLit } from '../utils/uni-component/index.js';
import {
  englishWording,
  type Wording,
  propertyTypeName,
} from '../utils/wording.js';
import type { Property } from '../view-manager/property.js';
import type { SingleView } from '../view-manager/single-view.js';

export function propertyLabel(property: Property, wording: Wording): string {
  const name = property.name$.value;
  return property.workspace && name
    ? name + ' · ' + wording(DATA_VIEW_WORKSPACE)
    : name;
}

function availableProperties(view: SingleView) {
  return view.propertiesRaw$.value.filter(p => p.workspace && p.hide$.value);
}

export function canOpenNewPropertyMenu(view: SingleView) {
  return (
    !view.readonly$.value &&
    (!view.propertiesLocked$.value || availableProperties(view).length > 0)
  );
}

/** The name of the type `property` has, in the host language. */
const currentTypeName = (property: Property, wording: Wording) => {
  const meta = property.view.propertyMetas$.value.find(
    v => v.type === property.type$.value
  );
  return meta ? propertyTypeName(wording, meta.config) : undefined;
};

/**
 * The name of a property whose source its host locked (ADR 0035 amendment
 * of 2026-10-29): shown, not editable, with the reason under it, so a menu
 * that lost its rename, type, duplicate and delete says why.
 */
const lockedNameConfig =
  (property: Property, wording: Wording): MenuConfig =>
  () =>
    html`
    <div
      data-testid="dv-property-locked"
      style="display:flex;flex-direction:column;gap:4px;padding:4px 6px;margin-bottom:8px;"
    >
      <div
        style="display:flex;align-items:center;gap:4px;font-size:14px;line-height:22px;"
      >
        <div class="affine-database-column-type-menu-icon">
          ${renderUniLit(property.icon)}
        </div>
        <span>${property.name$.value}</span>
      </div>
      <div
        style="font-size:12px;line-height:20px;color:var(--affine-text-secondary-color);"
      >
        ${wording(property.workspace ? DATA_VIEW_WORKSPACE : DATA_VIEW_PROPERTIES_LOCKED)}
      </div>
    </div>
  `;

export const inputConfig = (
  property: Property,
  wording: Wording = englishWording
): MenuConfig => {
  if (property.nameCanSet === false) {
    return lockedNameConfig(property, wording);
  }
  return menu.input({
    prefix: html`
      <div class="affine-database-column-type-menu-icon">
        ${renderUniLit(property.icon)}
      </div>
    `,
    initialValue: property.name$.value,
    placeholder: wording(DATA_VIEW_PROPERTY_NAME),
    testId: 'dv-property-name',
    // Persist on blur so the typed name survives the menu being dismissed by
    // a click outside, which never fires the completion path.
    onBlur: text => {
      property.nameSet(text);
    },
  });
};
export const typeConfig = (
  property: Property,
  wording: Wording = englishWording
) => {
  return menu.group({
    items: [
      menu.subMenu({
        name: wording(DATA_VIEW_PROPERTY_TYPE_ENTRY),
        hide: () => !property.typeCanSet,
        postfix: html` <div
          class="affine-database-column-type-icon"
          style="color: var(--affine-text-secondary-color);gap:4px;font-size: 14px;"
        >
          ${renderUniLit(property.icon)} ${currentTypeName(property, wording)}
        </div>`,
        options: {
          title: {
            text: wording(DATA_VIEW_PROPERTY_TYPE),
          },
          items: [
            menu.group({
              items: property.view.propertyMetas$.value.map(config => {
                return menu.action({
                  isSelected: config.type === property.type$.value,
                  name: propertyTypeName(wording, config.config),
                  prefix: renderUniLit(config.renderer.icon),
                  select: () => {
                    if (property.type$.value === config.type) {
                      return;
                    }
                    property.typeSet?.(config.type);
                  },
                });
              }),
            }),
          ],
        },
      }),
    ],
  });
};

/**
 * "Date mode" of a date property (ADR 0061): None, Due date, Expiry date or
 * Start date, stored as the property's `data.mode` (absent for none) and
 * shared by every view. A due or an expiry date turns its past cells red
 * (`isDatePast`); None and a start date never do. Shown only on a date
 * property whose data can be written and whose source is not locked by its
 * host.
 */
export const dateModeConfig = (
  property: Property,
  wording: Wording = englishWording
): MenuConfig => {
  const current = () => readDateMode(property.data$.value.mode);
  const nameOf = (mode: DateMode | undefined) =>
    wording(mode ? DATE_MODE_WORDINGS[mode] : DATE_MODE_NONE);
  return menu.subMenu({
    name: wording(DATE_MODE_MENU),
    hide: () =>
      property.type$.value !== 'date' ||
      property.dataCanSet === false ||
      property.nameCanSet === false,
    postfix: html`<div
      style="color: var(--affine-text-secondary-color);font-size: 14px;"
    >
      ${nameOf(current())}
    </div>`,
    options: {
      title: { text: wording(DATE_MODE_MENU) },
      items: [
        menu.group({
          items: [undefined, ...DATE_MODES].map(mode =>
            menu.action({
              name: nameOf(mode),
              isSelected: current() === mode,
              testId: `dv-date-mode-${mode ?? 'none'}`,
              select: () => {
                if (current() === mode) return;
                property.dataUpdate(() => ({ mode }));
              },
            })
          ),
        }),
      ],
    },
  });
};

/**
 * The settings the property's type declares (`PropertyConfig.menu`, ADR
 * 0062), under the date mode's rule: none while the data or the name cannot
 * be written. Read at each render: a type change swaps them.
 */
export const typeSettingsConfig = (
  property: Property,
  wording: Wording = englishWording
): MenuConfig =>
  menu.dynamic(() => {
    if (property.dataCanSet === false || property.nameCanSet === false) {
      return [];
    }
    return property.meta$.value?.config.menu?.({ property, wording }) ?? [];
  });

/** What a property menu's opener adds around the shared entries. */
export type PropertyMenuSlots = {
  /** Right after the type (the table's "Number Format"). */
  afterType?: MenuConfig[];
  /** Beside "Hide In View", in its group: what this view alone stores. */
  viewScoped?: MenuConfig[];
  /** Between "Hide In View" and the duplicate/delete group. */
  beforeOperations?: MenuConfig[];
  /** The opener's words (`wordingOf(std)`); English without it. */
  wording?: Wording;
};

/**
 * The edit menu of one property: the very menu the table's column header
 * opens, rename and type first, duplicate and delete last. Every opener
 * reads it from here (the table header with its own filter, sort, insert
 * and move entries in `slots`; the properties list of every view as is), so
 * the title keeps the header's rules wherever it is edited: no type change,
 * no hide, no delete, because `typeCanSet`, `hideCanSet` and `canDelete` say
 * so. Rename, type, duplicate and delete write the data source, every view
 * at once; "Hide In View" writes this view only.
 *
 * The caller checks `readonly$` before opening it, as the header does.
 *
 * ponytail: "Number Format" stays a table slot (its bar is a table/pc
 * element, behind `enable_number_formatting`, off in Labre), so the
 * properties list does not offer it. Move the bar to core and the entry into
 * this list when the flag ships. The virtual table header still spells its
 * own copy of these entries; point it here in a dedicated pass.
 */
export const propertyMenuItems = (
  property: Property,
  slots: PropertyMenuSlots = {}
): MenuConfig[] => {
  const wording = slots.wording ?? englishWording;
  return [
    inputConfig(property, wording),
    typeConfig(property, wording),
    dateModeConfig(property, wording),
    typeSettingsConfig(property, wording),
    ...(slots.afterType ?? []),
    menu.group({
      items: [
        menu.action({
          name: wording(DATA_VIEW_PROPERTY_HIDE_IN_VIEW),
          prefix: ViewIcon(),
          hide: () => !property.hideCanSet,
          select: () => {
            property.hideSet(true);
          },
        }),
        ...(slots.viewScoped ?? []),
      ],
    }),
    ...(slots.beforeOperations ?? []),
    menu.group({
      items: [
        menu.action({
          name: wording(TOOLBAR_DUPLICATE),
          prefix: DuplicateIcon(),
          hide: () => !property.canDuplicate,
          select: () => {
            property.duplicate?.();
          },
        }),
        menu.action({
          name: wording(TOOLBAR_DELETE),
          prefix: DeleteIcon(),
          hide: () => !property.canDelete,
          select: () => {
            property.delete?.();
          },
          class: {
            'delete-item': true,
          },
        }),
      ],
    }),
  ];
};

/**
 * A property menu opened from a list of properties sits BESIDE the list, on
 * the side with more room, and stays inside the viewport: below the row it
 * covered the list, and in a host's narrow sidebar (labre, about 470px) it
 * hid the very rows it edits, its « Type » sub-menu half off screen (labre
 * recette of 1.1). The sub-menu then opens on the same side
 * (`nestedSubMenuPosition`).
 */
export const besideListMiddleware = () => [
  autoPlacement({ allowedPlacements: ['right-start', 'left-start'] }),
  offset(4),
  shift({ padding: 8, crossAxis: true }),
];

export const popPropertyMenu = (
  target: PopupTarget,
  property: Property,
  slots?: PropertyMenuSlots,
  placement: { beside?: boolean } = {}
) =>
  popMenu(target, {
    options: { items: propertyMenuItems(property, slots) },
    middleware: placement.beside ? besideListMiddleware() : undefined,
  });

/** How long a gesture waits for the property it added to be displayed. */
const PROPERTY_SHOWN_TIMEOUT_MS = 10_000;

/**
 * Runs `then` on the frame after `view` displays the property `id` (and
 * the elements drawing it have updated), or never
 * if it does not arrive within `timeoutMs`. Returns a cancel.
 *
 * A gesture that adds a property and then opens its title editor must wait
 * for THAT property, never open "the last column next frame": a host whose
 * data source applies the add asynchronously (it first reads its server)
 * has not drawn the new column yet, and the previous column opened instead.
 */
export const whenPropertyShown = (
  view: Pick<SingleView, 'properties$'>,
  id: string,
  then: () => void,
  timeoutMs = PROPERTY_SHOWN_TIMEOUT_MS
): (() => void) => {
  let done = false;
  let unsubscribe: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const finish = (shown: boolean) => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    unsubscribe?.();
    // A task first: every microtask that renders the new property (Lit's
    // updates, nested ones included) has run by then; then the frame.
    if (shown) setTimeout(() => requestAnimationFrame(then));
  };
  unsubscribe = view.properties$.subscribe(list => {
    if (list.some(property => property.id === id)) finish(true);
  });
  // Already displayed: `subscribe` ran `finish` before `unsubscribe` existed.
  if (done) unsubscribe();
  else timer = setTimeout(() => finish(false), timeoutMs);
  return () => finish(false);
};

/**
 * The type picker of a new property, as the table header's "+", a column's
 * "Insert left / right", the properties list and the record detail draw
 * it: one entry
 * per type the source offers, named after the type. Nothing is written until
 * a type is picked: Escape or a click outside closes the menu and creates
 * nothing. The property is added at `position` (the end of the source by
 * default, every view), under the type's own name, and `onAdd` gets its id
 * so the opener can open its menu for the rename. Insert left / right and
 * the record detail had each their own path, which added a Multi-select at
 * once or copied this picker (#796).
 */
export const popNewPropertyMenu = (
  target: PopupTarget,
  view: SingleView,
  options: {
    title: string;
    onAdd?: (id: string) => void;
    wording?: Wording;
    position?: InsertToPosition;
    includeWorkspace?: boolean;
  }
) => {
  const wording = options.wording ?? englishWording;
  return popMenu(target, {
    options: {
      title: {
        text:
          options.includeWorkspace && view.propertiesLocked$.value
            ? wording(DATA_VIEW_WORKSPACE_PROPERTIES)
            : options.title,
      },
      items: [
        menu.group({
          items: (options.includeWorkspace && view.propertiesLocked$.value
            ? []
            : view.propertyMetas$.value
          ).map(meta =>
            menu.action({
              name: propertyTypeName(wording, meta.config),
              prefix: renderUniLit(meta.renderer.icon),
              select: () => {
                // Written resolved: a stored name is never re-translated.
                const id = view.propertyAdd(options.position ?? 'end', {
                  type: meta.type,
                  name: propertyTypeName(wording, meta.config),
                });
                if (id) options.onAdd?.(id);
              },
            })
          ),
        }),
        ...(options.includeWorkspace
          ? [
              menu.dynamic(() => {
                const available = availableProperties(view);
                if (!available.length) return [];
                return [
                  menu.group({
                    items: [
                      ...(!view.propertiesLocked$.value
                        ? [
                            () =>
                              html`<div class="properties-group-title" style="padding:4px 6px">${wording(DATA_VIEW_WORKSPACE_PROPERTIES)}</div>`,
                          ]
                        : []),
                      ...available.map(property =>
                        menu.action({
                          name: property.name$.value,
                          prefix: renderUniLit(property.icon),
                          select: () => {
                            if (view.readonly$.peek()) return;
                            // A menu can outlive a permission change.
                            availableProperties(view)
                              .find(p => p.id === property.id)
                              ?.hideSet(false);
                          },
                        })
                      ),
                    ],
                  }),
                ];
              }),
            ]
          : []),
      ],
    },
  });
};
