import {
  insertPositionToIndex,
  type InsertToPosition,
} from '@labre/affine-shared/utils';
import {
  computed,
  effect,
  type ReadonlySignal,
  signal,
} from '@preact/signals-core';

import type { GroupBy, GroupProperty } from '../common/types.js';
import { creationDefaults } from '../filter/generate-default-values.js';
import type { FilterGroup } from '../filter/types.js';
import type { DVJSON } from '../property/types.js';
import type { TypeInstance } from '../logical/type.js';
import { sortTraitKey } from '../sort/manager.js';
import { traceViewEvent } from '../telemetry.js';
import { createTraitKey } from '../traits/key.js';
import { computedLock } from '../utils/lock.js';
import type { Property } from '../view-manager/property.js';
import type { Row } from '../view-manager/row.js';
import type { SingleView } from '../view-manager/single-view.js';
import { groupCollapsed$, groupCollapsedSet } from './collapsed-state.js';
import { defaultGroupBy } from './default.js';
import { bucketRows } from './group-rows.js';
import { findGroupByConfigByName, getGroupByService } from './matcher.js';
import { isDateGroupInfo, orderGroupKeys } from './rules.js';
import type { GroupByConfig } from './types.js';
import { type Wording } from '../utils/wording.js';

export type GroupInfo<
  RawValue = unknown,
  JsonValue = unknown,
  Data extends Record<string, unknown> = Record<string, unknown>,
> = {
  config: GroupByConfig;
  property: Property<RawValue, JsonValue, Data>;
  tType: TypeInstance;
};

export class Group<
  RawValue = unknown,
  JsonValue = unknown,
  Data extends Record<string, unknown> = Record<string, unknown>,
> {
  rows: Row[] = [];

  constructor(
    public readonly key: string,
    public readonly value: JsonValue,
    private readonly groupInfo: GroupInfo<RawValue, JsonValue, Data>,
    public readonly manager: GroupTrait
  ) {}

  get property() {
    return this.groupInfo.property;
  }

  name$ = computed(() => {
    const type = this.property.dataType$.value;
    if (!type) {
      return '';
    }
    return this.groupInfo.config.groupName(type, this.value, undefined, {
      key: this.key,
    });
  });

  /** The title of the group as its header reads, in the words of `wording`. */
  nameIn(wording: Wording, locale?: string): string {
    const type = this.property.dataType$.value;
    if (!type) return '';
    const { config } = this;
    const naming = { key: this.key, locale };
    return config.label
      ? config.label(this.value, {
          type,
          wording,
          propertyName: this.property.name$.value,
          ...naming,
        })
      : config.groupName(type, this.value, wording, naming);
  }

  private get config() {
    return this.groupInfo.config;
  }

  get tType() {
    return this.groupInfo.tType;
  }

  get view() {
    return this.config.view;
  }
}

export { isDateGroupInfo, orderGroupKeys };

/**
 * Move `groupKey` to `position` inside `keys`, or leave the order untouched
 * when the move cannot be honoured: an unknown group, an unknown anchor, or a
 * group dropped onto itself. Reordering blindly would splice at index -1 and
 * quietly destroy the manual order of an unrelated group.
 */
export const reorderGroupKeys = (
  keys: string[],
  groupKey: string,
  position: InsertToPosition
) => {
  const currentIndex = keys.findIndex(key => key === groupKey);
  if (currentIndex < 0) {
    return keys;
  }
  if (typeof position === 'object') {
    if (position.id === groupKey) {
      return keys;
    }
    if (!keys.includes(position.id)) {
      return keys;
    }
  }

  const reordered = [...keys];
  reordered.splice(currentIndex, 1);
  const index = insertPositionToIndex(position, reordered, key => key);
  if (index < 0) {
    return keys;
  }
  reordered.splice(index, 0, groupKey);
  return reordered;
};

export class GroupTrait {
  /**
   * Reading direction of a date grouping. Kept in a signal so the UI can flip
   * it, and mirrored from the stored `groupBy.sort` so a reload reads the same
   * way round.
   */
  sortAsc$ = signal(true);

  groupInfo$ = computed<GroupInfo | undefined>(() => {
    const groupBy = this.groupBy$.value;
    if (!groupBy) {
      return;
    }
    const property = this.view.propertyGetOrCreate(groupBy.columnId);
    if (!property || property.workspace) {
      return;
    }
    const tType = property.dataType$.value;
    if (!tType) {
      return;
    }
    const groupByService = getGroupByService(this.view.manager.dataSource);
    // The stored name wins: a date property offers several grains and only the
    // name says which one was chosen. Matching on the type alone would snap a
    // "by month" grouping back to the default grain on every reload.
    const result =
      (groupBy.name != null
        ? findGroupByConfigByName(this.view.manager.dataSource, groupBy.name)
        : undefined) ?? groupByService?.matcher.match(tType);
    if (!result) {
      return;
    }
    return {
      config: result,
      property,
      tType: tType,
    };
  });

  staticInfo$ = computed(() => {
    const groupInfo = this.groupInfo$.value;
    if (!groupInfo) {
      return;
    }
    const staticMap = Object.fromEntries(
      groupInfo.config
        .defaultKeys(groupInfo.tType)
        .map(({ key, value }) => [key, new Group(key, value, groupInfo, this)])
    );
    return {
      staticMap,
      groupInfo,
    };
  });

  groupDataMap$ = computed(() => {
    const groupInfo = this.groupInfo$.value;
    if (!groupInfo) {
      return;
    }
    const buckets = bucketRows(
      groupInfo.config,
      groupInfo.tType,
      this.view.rows$.value,
      row =>
        this.view.cellGetOrCreate(row.rowId, groupInfo.property.id).jsonValue$
          .value
    );
    const groupMap: Record<string, Group> = Object.create(null);
    for (const [key, { value, rows }] of Object.entries(buckets)) {
      const group = new Group(key, value, groupInfo, this);
      group.rows = rows;
      groupMap[key] = group;
    }
    return groupMap;
  });

  groupsDataList$ = computedLock(
    computed(() => {
      const groupMap = this.groupDataMap$.value;
      if (!groupMap) {
        return;
      }
      const sortedGroup = orderGroupKeys(
        Object.keys(groupMap),
        this.groupInfo$.value,
        this.ops.sortGroup,
        this.sortAsc$.value
      );
      sortedGroup.forEach(key => {
        if (!groupMap[key]) return;
        // Manual card order only breaks ties while an explicit sort is active.
        const rows = this.ops.sortRow(key, groupMap[key].rows);
        const sort = this.view.criteria && this.view.traitGet(sortTraitKey);
        groupMap[key].rows = sort?.sort(rows) ?? rows;
      });
      return sortedGroup
        .map(key => groupMap[key])
        .filter((v): v is Group => v != null);
    }),
    this.view.isLocked$
  );

  /**
   * The groups a view draws: every group but the ones its stored
   * `groupProperties` hide (ADR 0035 §8, B8). `groupsDataList$` keeps them
   * all, because a reorder or a card move writes an entry for every key and
   * must not drop a hidden group's.
   */
  visibleGroups$ = computed(() => {
    const groups = this.groupsDataList$.value;
    const hidden = this.ops.groupHidden;
    if (!groups || !hidden) return groups;
    return groups.filter(group => !hidden(group.key));
  });

  /** The hidden groups, listed at the end of the view to be shown again. */
  hiddenGroups$ = computed(() => {
    const groups = this.groupsDataList$.value;
    const hidden = this.ops.groupHidden;
    if (!groups || !hidden) return [];
    return groups.filter(group => hidden(group.key));
  });

  /** Whether the view stores hidden groups (every preset of 0.49 does). */
  get groupsCanHide(): boolean {
    return this.ops.groupHideSet != null;
  }

  /**
   * Hide or show a group for everyone: a view setting, written to the view's
   * `groupProperties` on the gesture, never when nothing changes.
   */
  groupHideSet(groupKey: string, hide: boolean) {
    const set = this.ops.groupHideSet;
    const groups = this.groupsDataList$.value;
    if (!set || !groups || this.view.readonly$.value) return;
    set(
      groups.map(group => group.key),
      groupKey,
      hide
    );
  }

  /** Whether a group is folded: personal, on this device, never stored. */
  collapsed$(groupKey: string) {
    return groupCollapsed$(this.view.id, groupKey);
  }

  collapsedSet(groupKey: string, collapsed: boolean) {
    groupCollapsedSet(this.view.id, groupKey, collapsed);
  }

  updateData = (data: NonNullable<unknown>) => {
    const property = this.property$.value;
    if (!property) {
      return;
    }
    this.view.propertyGetOrCreate(property.id).dataUpdate(() => data);
  };

  /** Absent when the property makes no group, or the view is read-only. */
  get addGroup() {
    if (this.view.readonly$.value) return;
    return this.property$.value?.meta$.value?.config.addGroup;
  }

  property$ = computed(() => {
    const groupInfo = this.groupInfo$.value;
    if (!groupInfo) {
      return;
    }
    return groupInfo.property;
  });

  constructor(
    private readonly groupBy$: ReadonlySignal<GroupBy | undefined>,
    public view: SingleView,
    private readonly ops: {
      groupBySet: (groupBy: GroupBy | undefined) => void;
      sortGroup: (keys: string[]) => string[];
      sortRow: (groupKey: string, rows: Row[]) => Row[];
      storedGroups?: () => readonly GroupProperty[];
      changeGroupSort: (keys: string[]) => void;
      changeRowSort: (
        groupKeys: string[],
        groupKey: string,
        keys: string[]
      ) => void;
      /** Absent: the view hides no group (ops written before 0.49). */
      groupHidden?: (groupKey: string) => boolean;
      groupHideSet?: (
        groupKeys: string[],
        groupKey: string,
        hide: boolean
      ) => void;
    }
  ) {
    // Mirror the stored reading direction into the signal the UI drives.
    effect(() => {
      const desc = this.groupBy$.value?.sort?.desc;
      if (desc != null && this.sortAsc$.value === desc) {
        this.sortAsc$.value = !desc;
      }
    });
  }

  /**
   * Whether the current grouping reads a date property, and so offers grains
   * and a reading direction rather than a manual group order.
   */
  isDateGroup$ = computed(() => isDateGroupInfo(this.groupInfo$.value));

  /**
   * Re-read the same property at another grain — relative, day, week, month,
   * year — keeping the reading direction.
   */
  changeGroupMode(modeName: string) {
    const property = this.property$.value;
    const propertyId = property?.id;
    if (!propertyId) {
      return;
    }
    if (this.groupBy$.value?.name !== modeName) {
      traceViewEvent(this.view, 'DatabaseGroupChanged', {
        groupBy: modeName,
        propertyType: property.type$.value,
      });
    }
    this.ops.groupBySet({
      type: 'groupBy',
      columnId: propertyId,
      name: modeName,
      sort: { desc: !this.sortAsc$.value },
    });
  }

  /**
   * Flip a date grouping between oldest-first and newest-first.
   */
  setDateSortOrder(asc: boolean) {
    this.sortAsc$.value = asc;
    const groupBy = this.groupBy$.value;
    if (groupBy) {
      this.ops.groupBySet({ ...groupBy, sort: { desc: !asc } });
    }
  }

  /** Resolve the live target before creating anything. A selected group
   * can refine a filter default, but cannot contradict a required value. */
  creationTarget(key: string, filter: FilterGroup | undefined) {
    const info = this.groupInfo$.peek();
    const group = this.groupDataMap$.peek()?.[key];
    if (!info || !group || !info.config.addToGroup) return;
    const columnId = info.property.id;
    const belongs = (value: DVJSON) =>
      info.config.valuesGroup(value, info.tType).some(g => g.key === key);
    const add = info.config.addToGroup;
    const defaults = filter?.conditions.length
      ? creationDefaults(filter, {
          columnId,
          belongs,
          add: value => (group.value == null ? null : add(group.value, value)),
        })
      : (Object.create(null) as Record<string, DVJSON>);
    if (!defaults) return;
    return { request: { columnId, key }, defaults };
  }

  addToGroup(rowId: string, key: string) {
    this.view.lockRows(false);
    const groupMap = this.groupDataMap$.value;
    const groupInfo = this.groupInfo$.value;
    if (!groupMap || !groupInfo) {
      return;
    }
    const addTo = groupInfo.config.addToGroup;
    if (addTo === false) {
      return;
    }
    const v = groupMap[key]?.value;
    if (v != null) {
      const cell = this.view.cellGetOrCreate(rowId, groupInfo.property.id);
      const current = cell.jsonValue$.value;
      // The filter may have put the new row into this group already.
      if (
        groupInfo.config
          .valuesGroup(current, groupInfo.tType)
          .some(group => group.key === key)
      )
        return;
      const newValue = addTo(v, current);
      // The group config works on the json value (a tag id, a list of
      // ids): written as json, so a type whose raw value holds more (a
      // relation's links, ADR 0062) merges instead of being replaced.
      cell.jsonValueSet(newValue);
    }
  }

  changeCardSort(groupKey: string, cardIds: string[], sharedKeys?: string[]) {
    const keys = sharedKeys ?? this.groupsDataList$.value?.map(v => v.key);
    if (keys) this.ops.changeRowSort(keys, groupKey, cardIds);
  }

  changeGroup(columnId: string | undefined) {
    if (columnId == null) {
      if (this.groupBy$.value) {
        traceViewEvent(this.view, 'DatabaseGroupChanged', { groupBy: 'none' });
      }
      this.ops.groupBySet(undefined);
      return;
    }
    const column = this.view.propertyGetOrCreate(columnId);
    if (column.workspace) return;
    const propertyMeta = this.view.manager.dataSource.propertyMetaGet(
      column.type$.value
    );
    if (propertyMeta) {
      const groupBy = defaultGroupBy(
        this.view.manager.dataSource,
        propertyMeta,
        column.id,
        column.data$.value
      );
      if (groupBy) {
        groupBy.sort = { desc: !this.sortAsc$.value };
      }
      if (groupBy && columnId !== this.groupBy$.value?.columnId) {
        traceViewEvent(this.view, 'DatabaseGroupChanged', {
          groupBy: groupBy.name,
          propertyType: column.type$.value,
        });
      }
      this.ops.groupBySet(groupBy);
    }
  }

  changeGroupSort(keys: string[]) {
    this.ops.changeGroupSort(keys);
  }

  defaultGroupProperty(key: string): GroupProperty {
    return {
      key,
      hide: false,
      manuallyCardSort: [],
    };
  }

  moveCardTo(
    rowId: string,
    fromGroupKey: string | undefined,
    toGroupKey: string,
    position: InsertToPosition
  ) {
    this.view.lockRows(false);
    if (
      this.view.criteria &&
      !this.view.rowsRaw$.value.some(row => row.rowId === rowId)
    )
      return;
    const groupMap = this.groupDataMap$.value;
    const target = groupMap?.[toGroupKey];
    if (!groupMap || !target) {
      return;
    }
    if (fromGroupKey == null) {
      // Positioning a newly created row must preserve the filter's other tags.
      if (!this.groupInfo$.value?.config.addToGroup) return;
      this.addToGroup(rowId, toGroupKey);
    } else if (fromGroupKey !== toGroupKey) {
      const propertyId = this.property$.value?.id;
      if (!propertyId) {
        return;
      }
      const remove =
        this.groupInfo$.value?.config.removeFromGroup ?? (() => null);
      const group = fromGroupKey != null ? groupMap[fromGroupKey] : undefined;
      let newValue: unknown = null;
      if (group) {
        newValue = remove(
          group.value,
          this.view.cellGetOrCreate(rowId, propertyId).jsonValue$.value
        );
      }
      const addTo = this.groupInfo$.value?.config.addToGroup;
      if (addTo === false || addTo == null) {
        return;
      }
      newValue = addTo(target.value, newValue);
      this.view.cellGetOrCreate(rowId, propertyId).jsonValueSet(newValue);
    }
    // Display order can include private criteria. Rebuild the manual order
    // from authorized source rows and the local grouping field alone.
    const info = this.groupInfo$.value;
    let ids: string[];
    let sharedKeys: string[] | undefined;
    if (this.view.criteria && info) {
      const raw = this.view.rowsRaw$.value;
      const buckets = bucketRows(
        info.config,
        info.tType,
        raw,
        row =>
          this.view.cellGetOrCreate(row.rowId, info.property.id).jsonValue$
            .value
      );
      const stored = this.ops.storedGroups?.() ?? [];
      sharedKeys = orderGroupKeys(
        [
          ...new Set([
            ...Object.keys(buckets),
            ...stored.map(g => g.key),
            toGroupKey,
          ]),
        ],
        info,
        this.ops.sortGroup,
        this.sortAsc$.value
      );
      const order = this.ops.sortRow(
        toGroupKey,
        buckets[toGroupKey]?.rows ?? []
      );
      // Retain already stored opaque ids outside this reader's source without
      // constructing a row or fetching any cell for them.
      const known = new Set(raw.map(row => row.rowId));
      ids = order.map(row => row.rowId);
      stored
        .find(g => g.key === toGroupKey)
        ?.manuallyCardSort.forEach((id, index) => {
          if (!known.has(id)) ids.splice(index, 0, id);
        });
    } else ids = groupMap[toGroupKey]?.rows.map(row => row.rowId) ?? [];
    const rows = ids.filter(id => id !== rowId);
    const index = insertPositionToIndex(position, rows, row => row);
    rows.splice(index, 0, rowId);
    this.changeCardSort(toGroupKey, rows, sharedKeys);
  }

  moveGroupTo(groupKey: string, position: InsertToPosition) {
    this.view.lockRows(false);
    const groups = this.groupsDataList$.value;
    if (!groups) {
      return;
    }
    const currentKeys = groups.map(v => v.key);
    const reorderedKeys = reorderGroupKeys(currentKeys, groupKey, position);
    if (
      currentKeys.length === reorderedKeys.length &&
      currentKeys.every((key, index) => key === reorderedKeys[index])
    ) {
      return;
    }
    this.changeGroupSort(reorderedKeys);
  }

  removeFromGroup(rowId: string, key: string) {
    this.view.lockRows(false);
    const groupMap = this.groupDataMap$.value;
    if (!groupMap) {
      return;
    }
    const propertyId = this.property$.value?.id;
    if (!propertyId) {
      return;
    }
    const remove =
      this.groupInfo$.value?.config.removeFromGroup ?? (() => undefined);
    const newValue = remove(
      groupMap[key]?.value ?? null,
      this.view.cellGetOrCreate(rowId, propertyId).jsonValue$.value
    );
    // Json, as `addToGroup` writes it.
    this.view.cellGetOrCreate(rowId, propertyId).jsonValueSet(newValue);
  }

  updateValue(rows: string[], value: unknown) {
    this.view.lockRows(false);
    const propertyId = this.property$.value?.id;
    if (!propertyId) {
      return;
    }
    rows.forEach(rowId => {
      this.view.cellGetOrCreate(rowId, propertyId).jsonValueSet(value);
    });
  }
}

export const groupTraitKey = createTraitKey<GroupTrait>('group');

export { sortByManually } from './group-properties.js';
