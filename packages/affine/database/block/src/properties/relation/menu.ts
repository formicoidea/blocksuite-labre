import { menu, type MenuConfig } from '@labre/affine-components/context-menu';
import type { Property, Wording } from '@labre/affine-database-engine';
import { html } from 'lit';

import {
  DATABASE_RELATION_LIMIT,
  DATABASE_RELATION_LIMIT_NONE,
  DATABASE_RELATION_LIMIT_ONE,
  DATABASE_RELATION_MIRROR_OF,
  DATABASE_RELATION_NOT_SET,
  DATABASE_RELATION_RELATED_TO,
  DATABASE_RELATION_SHOW_ON,
  DATABASE_RELATION_SHOWN_ON,
  DATABASE_RELATION_UNAVAILABLE,
} from '../../translations.js';
import {
  type RelationHost,
  relationHostOfView,
  type RelationPropertyData,
} from './host.js';

/** A line of a settings menu that is read, never picked. */
export const settingsInfo =
  (text: string, testId?: string): MenuConfig =>
  () =>
    html`<div
      data-testid="${testId ?? 'dv-settings-info'}"
      style="padding:4px 8px;font-size:12px;line-height:20px;color:var(--affine-text-secondary-color);"
    >
      ${text}
    </div>`;

/** The current value beside a sub-menu's name. */
export const settingsPostfix = (text: string) =>
  html`<div style="color:var(--affine-text-secondary-color);font-size:14px;">
    ${text}
  </div>`;

/** The title the host gives a source; its id when the host lists no such source. */
export const sourceTitle = (host: RelationHost, sourceId: string) =>
  host.sources$.value.find(source => source.id === sourceId)?.title ?? sourceId;

const limitMenu = (
  property: Property,
  wording: Wording,
  data: () => RelationPropertyData
): MenuConfig => {
  const noLimit = { limit: undefined, wording: DATABASE_RELATION_LIMIT_NONE };
  const options = [
    noLimit,
    { limit: 'one' as const, wording: DATABASE_RELATION_LIMIT_ONE },
  ];
  const current = () =>
    options.find(option => option.limit === data().limit) ?? noLimit;
  return menu.subMenu({
    name: wording(DATABASE_RELATION_LIMIT),
    testId: 'dv-relation-limit',
    postfix: settingsPostfix(wording(current().wording)),
    options: {
      title: { text: wording(DATABASE_RELATION_LIMIT) },
      items: [
        menu.group({
          items: options.map(option =>
            menu.action({
              name: wording(option.wording),
              isSelected: current() === option,
              testId: `dv-relation-limit-${option.limit ?? 'none'}`,
              // Configuring is one flow: the menu stays open on a choice.
              closeOnSelect: false,
              select: () => {
                if (current() === option) return;
                property.dataUpdate(() => ({ limit: option.limit }));
              },
            })
          ),
        }),
      ],
    },
  });
};

const relatedToMenu = (
  property: Property,
  wording: Wording,
  host: RelationHost,
  data: () => RelationPropertyData
): MenuConfig => {
  const sourceId = data().sourceId;
  return menu.subMenu({
    name: wording(DATABASE_RELATION_RELATED_TO),
    testId: 'dv-relation-related-to',
    postfix: settingsPostfix(
      sourceId
        ? sourceTitle(host, sourceId)
        : wording(DATABASE_RELATION_NOT_SET)
    ),
    options: {
      title: { text: wording(DATABASE_RELATION_RELATED_TO) },
      items: [
        menu.dynamic(() =>
          host.sources$.value.map(source =>
            menu.action({
              name: source.title,
              isSelected: source.id === data().sourceId,
              testId: 'dv-relation-source',
              closeOnSelect: false,
              select: () => {
                if (source.id === data().sourceId) return;
                property.dataUpdate(() => ({ sourceId: source.id }));
              },
            })
          )
        ),
      ],
    },
  });
};

/**
 * The forward columns whose mirror the host is creating, per host: a
 * second "Show on" before the first resolves would create a second
 * mirror. Keyed by host so two editors never share the guard.
 */
const pendingMirrors = new WeakMap<RelationHost, Set<string>>();

/**
 * The host's mirror creation, at most one in flight per forward column. A
 * refusal is logged (`console.error`, each time) and changes nothing: the
 * entry stays and the gesture can be made again. Never rejects.
 */
async function addMirror(
  host: RelationHost,
  args: Parameters<NonNullable<RelationHost['addReverseProperty']>>[0]
): Promise<void> {
  const pending = pendingMirrors.get(host) ?? new Set<string>();
  pendingMirrors.set(host, pending);
  const key = `${args.reverseOf.sourceId}/${args.reverseOf.propertyId}`;
  if (pending.has(key)) return;
  pending.add(key);
  try {
    await host.addReverseProperty?.(args);
  } catch (error) {
    console.error(error);
  } finally {
    pending.delete(key);
  }
}

/**
 * "Show on <target>": the two-way relation (D3). The host creates the
 * mirror column in the target source; the library writes nothing here.
 * Once the host lists a column of the target that mirrors this one, the
 * entry says so instead. Hidden without `addReverseProperty`.
 */
const showOnEntry = (
  property: Property,
  wording: Wording,
  host: RelationHost,
  data: () => RelationPropertyData
): MenuConfig =>
  menu.dynamic(() => {
    const target = data().sourceId;
    const current = host.currentSourceId;
    if (!target || current === undefined || !host.addReverseProperty) {
      return [];
    }
    const mirror = host
      .properties$(target)
      .value.find(
        column =>
          column.reverseOf?.sourceId === current &&
          column.reverseOf.propertyId === property.id
      );
    const source = sourceTitle(host, target);
    if (mirror) {
      return [
        settingsInfo(
          wording(DATABASE_RELATION_SHOWN_ON, { source, name: mirror.name }),
          'dv-relation-shown-on'
        ),
      ];
    }
    return [
      menu.action({
        name: wording(DATABASE_RELATION_SHOW_ON, { source }),
        testId: 'dv-relation-show-on',
        closeOnSelect: false,
        select: () => {
          void addMirror(host, {
            targetSourceId: target,
            name: sourceTitle(host, current),
            reverseOf: { sourceId: current, propertyId: property.id },
          });
        },
      }),
    ];
  });

/**
 * The settings of a `relation` column (ADR 0062, D8), drawn by the
 * property menu through `PropertyConfig.menu`: "Related to", "Limit" and
 * "Show on <target>". A mirror column (`reverseOf`) is bound to its forward
 * column: it says which, and keeps its limit only.
 */
export const relationSettings = ({
  property,
  wording,
}: {
  property: Property;
  wording: Wording;
}): MenuConfig[] => {
  const host = relationHostOfView(property.view);
  if (!host) {
    return [
      settingsInfo(
        wording(DATABASE_RELATION_UNAVAILABLE),
        'dv-relation-unavailable'
      ),
    ];
  }
  const data = () => property.data$.value as RelationPropertyData;
  const reverseOf = data().reverseOf;
  if (reverseOf) {
    return [
      settingsInfo(
        wording(DATABASE_RELATION_MIRROR_OF, {
          source: sourceTitle(host, reverseOf.sourceId),
        }),
        'dv-relation-mirror-of'
      ),
      limitMenu(property, wording, data),
    ];
  }
  return [
    relatedToMenu(property, wording, host, data),
    limitMenu(property, wording, data),
    showOnEntry(property, wording, host, data),
  ];
};
