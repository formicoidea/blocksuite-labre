import { computed, signal } from '@preact/signals-core';

import type { ViewCriteria } from '../data-source/base.js';
import { filterMatcher } from '../filter/filter-fn/matcher.js';
import type { Filter, FilterGroup } from '../filter/types.js';
import { emptyFilterGroup } from '../filter/utils.js';
import type { Sort } from '../sort/types.js';
import type { DataViewDataType } from '../view/data-view.js';
import type { SingleView } from './single-view.js';

const emptySort: Sort = { sortBy: [], manuallySort: [] };

// Map key order can change across Yjs replicas. Sort priority cannot.
function canonical(value: unknown): string {
  return JSON.stringify(value, (_, item: unknown) =>
    item && typeof item === 'object' && !Array.isArray(item)
      ? Object.fromEntries(
          Object.entries(item).sort(([a], [b]) => a.localeCompare(b))
        )
      : item
  );
}

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function differs(a: unknown, b: unknown) {
  return canonical(a) !== canonical(b);
}

export class CriteriaController {
  constructor(private readonly view: SingleView) {}

  private get source() {
    return this.view.manager.dataSource;
  }

  private port() {
    return this.source.viewPreferences?.(this.view.id);
  }

  private current() {
    return (
      this.view.manager.currentViewId$.value === this.view.id &&
      !this.view.shownAsFallback$.value &&
      !this.source.sourceMissing$?.value
    );
  }

  private stored() {
    const data = this.source.viewDataGet(this.view.id) as
      | ViewCriteria
      | undefined;
    return {
      filter: data?.filter ?? emptyFilterGroup,
      sort: data?.sort ?? emptySort,
    };
  }

  private available(id: string) {
    return (
      this.source.properties$.value.includes(id) ||
      this.source.workspacePropertyMap$?.value.has(id) === true
    );
  }

  // Empty branches left by inaccessible fields must not satisfy an OR.
  // Keep a newly chosen operator editable until it has an operand.
  private project(group: FilterGroup, complete = false): FilterGroup {
    return {
      ...group,
      conditions: group.conditions.flatMap((rule): Filter[] => {
        if (rule.type === 'group') {
          const nested = this.project(rule, complete);
          return nested.conditions.length || !rule.conditions.length
            ? [nested]
            : [];
        }
        const id = rule.left.name;
        if (!this.available(id)) return [];
        // Check arity again for restored preferences and direct commands.
        if (
          complete &&
          !filterMatcher.getFiltersByName(rule.function).some(
            fn =>
              fn.args.length === rule.args.length &&
              fn.args.every((arg, index) => {
                const value = rule.args[index]?.value;
                return value != null && arg.valueValidate(value);
              })
          )
        )
          return [];
        const field = this.source.workspacePropertyMap$?.value.get(id);
        if (field) {
          const type = this.source.propertyDataTypeGet(id);
          const fn =
            type &&
            filterMatcher
              .filterListBySelfType(type)
              .find(fn => fn.name === rule.function);
          if (
            !fn ||
            !fn.args.every((arg, index) => {
              const value = rule.args[index]?.value;
              return value == null ? !complete : arg.valueValidate(value);
            })
          )
            return [];
          if (field.type === 'select' || field.type === 'multi-select') {
            const options = field.data.options;
            for (const arg of rule.args) {
              if (arg.value == null) continue;
              if (
                !Array.isArray(options) ||
                !Array.isArray(arg.value) ||
                (complete && !arg.value.length) ||
                !arg.value.every(id => options.some(option => option.id === id))
              )
                return [];
            }
          }
        }
        return [rule];
      }),
    };
  }

  private projectSort(sort: Sort): Sort {
    return {
      ...sort,
      sortBy: sort.sortBy.filter(rule => this.available(rule.ref.name)),
    };
  }

  readonly effective$ = computed(() => {
    const saved = this.stored();
    const own = this.port()?.read();
    const sort = own?.sort?.value ?? saved.sort;
    return {
      filter: this.project(own?.filter?.value ?? saved.filter),
      sort: this.projectSort(sort),
    };
  });

  private readonly failed$ = signal(false);

  private safeDelta(changes: ViewCriteria): boolean {
    const { filter, sort } = changes;
    if (filter && differs(filter, this.project(filter, true))) return false;
    if (sort && !sort.sortBy.every(rule => this.available(rule.ref.name)))
      return false;
    // A reference carries an id only. An option is an id or list of ids.
    // Reject extra payloads, including labels smuggled in via a direct command.
    const plain = (rule: Filter): Filter =>
      rule.type === 'group'
        ? { type: 'group', op: rule.op, conditions: rule.conditions.map(plain) }
        : {
            type: 'filter',
            left: { type: 'ref', name: rule.left.name },
            function: rule.function,
            args: rule.args.map(arg => ({ type: 'literal', value: arg.value })),
          };
    if (filter && differs(filter, plain(filter))) return false;
    if (
      sort &&
      differs(sort, {
        manuallySort: sort.manuallySort,
        sortBy: sort.sortBy.map(({ ref, desc }) => ({
          ref: { type: 'ref', name: ref.name },
          desc,
        })),
      })
    )
      return false;
    return true;
  }

  private inspect() {
    const port = this.port();
    const saved = this.stored();
    const own = port?.read() ?? {};
    const changes: ViewCriteria = {};
    let conflict = false;
    if (own.filter && differs(own.filter.value, saved.filter)) {
      changes.filter = own.filter.value;
      conflict ||=
        !!own.filter.partialBase ||
        differs(own.filter.base, saved.filter) ||
        differs(saved.filter, this.project(saved.filter));
    }
    if (own.sort && differs(own.sort.value, saved.sort)) {
      changes.sort = own.sort.value;
      conflict ||=
        !!own.sort.partialBase ||
        differs(own.sort.base, saved.sort) ||
        differs(saved.sort, this.projectSort(saved.sort));
    }
    const dirty = !!(changes.filter || changes.sort);
    const allowed =
      !!port &&
      dirty &&
      !conflict &&
      this.current() &&
      !this.view.readonly$.value &&
      this.safeDelta(changes) &&
      port.canShare(changes);
    return { port, own, changes, dirty, conflict, allowed };
  }

  readonly state$ = computed(() => {
    const { dirty, conflict, allowed, port, changes } = this.inspect();
    const warning = conflict || this.failed$.value;
    const reason =
      dirty && !allowed && !warning ? port?.shareReason?.(changes) : undefined;
    return { dirty, conflict: warning, allowed, reason };
  });

  private layer<T>(
    requested: T,
    shared: T,
    previous: { value: T; base: T; partialBase?: true } | undefined,
    project: (input: T) => T
  ) {
    const value = project(requested);
    const visible = project(shared);
    if (!differs(value, visible)) return;
    const original = previous?.base ?? shared;
    const base = project(original);
    // Never persist an inaccessible operand, even as a conflict baseline.
    // A reduced projection cannot prove what a later editor meant to remove.
    const partial =
      previous?.partialBase ||
      differs(base, original) ||
      differs(shared, visible) ||
      differs(value, requested) ||
      (previous && differs(previous.value, project(previous.value)));
    return { value, base, ...(partial ? { partialBase: true as const } : {}) };
  }

  update(patch: ViewCriteria) {
    if (!this.current()) return;
    const port = this.port();
    const saved = this.stored();
    const next = { ...port?.read() };
    const touched: (keyof ViewCriteria)[] = [];
    if ('filter' in patch) {
      touched.push('filter');
      const filter = this.layer(
        patch.filter ?? emptyFilterGroup,
        saved.filter,
        next.filter,
        v => this.project(v)
      );
      if (filter) next.filter = filter;
      else delete next.filter;
    }
    if ('sort' in patch) {
      touched.push('sort');
      const sort = this.layer(
        patch.sort ?? emptySort,
        saved.sort,
        next.sort,
        v => this.projectSort(v)
      );
      if (sort) next.sort = sort;
      else delete next.sort;
    }
    if (!port) {
      // Catalogue-only hosts edit the shared view directly. Never replace
      // an incomplete layer with the visible subset, or bypass a lost port.
      if (
        this.source.viewPreferences ||
        this.view.readonly$.peek() ||
        next.filter?.partialBase ||
        next.sort?.partialBase
      )
        return;
      const delta: ViewCriteria = {};
      if (next.filter) delta.filter = next.filter.value;
      if (next.sort) delta.sort = next.sort.value;
      if (Object.keys(delta).length)
        this.source.viewDataUpdate<DataViewDataType & ViewCriteria>(
          this.view.id,
          () => delta
        );
      return;
    }
    port.write(copy(next), touched);
    this.failed$.value = false;
  }

  reset = () => {
    if (!this.current()) return;
    this.port()?.write({});
    this.failed$.value = false;
  };

  save = () => {
    const { allowed, port, changes, own } = this.inspect();
    if (!allowed || !port) return;
    const delta = copy(changes);
    try {
      this.source.viewDataUpdate<DataViewDataType & ViewCriteria>(
        this.view.id,
        data => {
          if (
            (changes.filter &&
              differs(data.filter ?? emptyFilterGroup, own.filter?.base)) ||
            (changes.sort && differs(data.sort ?? emptySort, own.sort?.base))
          )
            return {};
          return delta;
        }
      );
      const saved = this.stored();
      if (
        (changes.filter && differs(saved.filter, changes.filter)) ||
        (changes.sort && differs(saved.sort, changes.sort))
      ) {
        this.failed$.value = true;
        return;
      }
      const next = { ...port.read() };
      const touched: (keyof ViewCriteria)[] = [];
      if (changes.filter && !differs(next.filter, own.filter)) {
        delete next.filter;
        touched.push('filter');
      }
      if (changes.sort && !differs(next.sort, own.sort)) {
        delete next.sort;
        touched.push('sort');
      }
      if (touched.length) port.write(next, touched);
      this.failed$.value = false;
    } catch {
      this.failed$.value = true;
    }
  };
}
