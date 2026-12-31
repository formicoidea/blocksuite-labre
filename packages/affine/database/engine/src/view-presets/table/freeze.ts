import { menu } from '@labre/affine-components/context-menu';
import { css } from '@labre/affine-shared/styles';
import { PinIcon, UnpinIcon } from '@blocksuite/icons/lit';
import {
  computed,
  type ReadonlySignal,
  type Signal,
} from '@preact/signals-core';

import type { Wording } from '../../core/utils/wording.js';
import { ROW_COLOR_PROPERTY } from '../../core/view/color-rules.js';
import {
  DATA_VIEW_PROPERTY_FREEZE_UP_TO,
  DATA_VIEW_PROPERTY_UNFREEZE,
} from '../../translations.js';
import { DEFAULT_COLUMN_WIDTH, LEFT_TOOL_BAR_WIDTH } from './consts.js';
import { COLUMN_DIVIDER } from './styles.js';
import type { TableProperty, TableSingleView } from './table-view-manager.js';

/** The separator drawn after every column, frozen with it. */
export const DIVIDER_WIDTH = 1;

/** The share of the shown table several frozen columns may take (ADR 0070). */
const MAX_FROZEN_SHARE = 0.5;

/** The columns held in place while the others scroll (ADR 0070). */
export type FrozenColumns = {
  /** Where each one stands from the table's start, by property id, in order. */
  readonly lefts: ReadonlyMap<string, number>;
  /** Where the last one ends, its divider included; 0 with none. */
  readonly end: number;
  /** The last column a person froze: its divider marks the boundary. */
  readonly boundary?: string;
  /** The width the first one is drawn at when, alone, it is too wide. */
  readonly capped?: number;
};

/**
 * How many of the leading `widths` hold in half of `visible`, after `start`
 * (the rows' gutter). A column that does not fit scrolls, with every one
 * after it: the stored boundary stays, and freezes again on a wider screen.
 */
export function fittingColumns(
  widths: readonly number[],
  start: number,
  visible: number
): number {
  let end = start;
  const overflow = widths.findIndex(
    width => (end += width + DIVIDER_WIDTH) > visible * MAX_FROZEN_SHARE
  );
  return overflow < 0 ? widths.length : overflow;
}

/**
 * How wide the first column may be drawn when it is frozen alone: the others
 * keep room for a column of the default width, or half of a table too narrow
 * for that, as a phone's (#803). The stored width is untouched.
 */
function firstColumnRoom(start: number, visible: number): number {
  // Not measured yet: nothing to hold back.
  if (!visible) return Infinity;
  const kept = Math.min(visible * (1 - MAX_FROZEN_SHARE), DEFAULT_COLUMN_WIDTH);
  return Math.max(0, Math.floor(visible - kept - start - DIVIDER_WIDTH));
}

/**
 * The width a column is drawn at: its stored one, but for a first column
 * frozen alone that would leave the others no room (ADR 0070).
 */
export const drawnWidth = (
  { lefts, capped }: FrozenColumns,
  { id, width$ }: Pick<TableProperty, 'id' | 'width$'>
): number => (lefts.has(id) ? capped : undefined) ?? width$.value;

/**
 * What a table freezes at its present width: the first column asked for in
 * any case, then those that fit. The phone keeps its title in sight until a
 * person decides otherwise.
 */
export function frozenColumns(
  view: TableSingleView,
  visibleWidth$: ReadonlySignal<number>,
  phone = false
): ReadonlySignal<FrozenColumns> {
  const start$ = computed(() =>
    phone || view.readonly$.value ? 0 : LEFT_TOOL_BAR_WIDTH
  );
  const asked$ = computed(() => {
    const chosen = view.frozenProperties$.value;
    if (chosen || !phone) return chosen ?? [];
    const title = view.mainProperties$.value.titleColumn;
    return view.properties$.value.filter(({ id }) => id === title);
  });
  // Apart, so a table being resized redraws only when a column comes or goes.
  const count$ = computed(() =>
    Math.max(
      1,
      fittingColumns(
        asked$.value.map(({ width$ }) => width$.value),
        start$.value,
        visibleWidth$.value
      )
    )
  );
  const capped$ = computed(() => {
    const [first] = asked$.value;
    const room = firstColumnRoom(start$.value, visibleWidth$.value);
    return first && count$.value === 1 && first.width$.value > room
      ? room
      : undefined;
  });
  return computed(() => {
    const frozen = asked$.value.slice(0, count$.value);
    const capped = capped$.value;
    const lefts = new Map<string, number>();
    let end = start$.value;
    for (const { id, width$ } of frozen) {
      lefts.set(id, end);
      end += (capped ?? width$.value) + DIVIDER_WIDTH;
    }
    return {
      lefts,
      capped,
      end: frozen.length ? end : 0,
      boundary: view.frozenProperties$.value && frozen.at(-1)?.id,
    };
  });
}

/** Keeps `width$` at the shown width of `scroller`; returns the cleanup. */
export function followWidth(scroller: HTMLElement, width$: Signal<number>) {
  const observer = new ResizeObserver(() => {
    width$.value = scroller.clientWidth;
  });
  observer.observe(scroller);
  return () => observer.disconnect();
}

const LEFT = '--dv-frozen-left';
/** Set on a row by its selection, whose tint a frozen cell must repeat. */
export const FROZEN_TINT = '--dv-frozen-tint';
const UNSTUCK = '--dv-frozen-unstuck';

/** Holds an element at the place `frozenAt` gives it; paper does not scroll. */
export const frozenPlace = css({
  '&&': {
    position: 'sticky',
    insetInlineStart: `var(${UNSTUCK}, var(${LEFT}))`,
    zIndex: 1,
  },
  '@media print': { '&&': { insetInlineStart: 'auto' } },
});

/**
 * The other columns pass under a frozen one: it is opaque, with what tints
 * its row (the selection, else a colour rule) painted over the page colour.
 */
const surface = {
  backgroundColor: 'var(--affine-background-primary-color)',
  backgroundImage: `linear-gradient(var(${FROZEN_TINT}, var(${ROW_COLOR_PROPERTY}, transparent)) 0 0)`,
};
export const frozenSurface = css({ '&&': surface });

/** The virtual table's box of frozen cells: it takes no room of its own. */
export const frozenCells = css({
  position: 'sticky',
  insetInlineStart: 0,
  width: 0,
  height: 0,
  zIndex: 1,
  '&& > *': surface,
  '@media print': { insetInlineStart: 'auto' },
});

export const frozenColumn = `${frozenPlace} ${frozenSurface}`;

/** Set on a floating copy of a row, which no scroller holds. */
export const unstickFrozen = (copy: HTMLElement) =>
  copy.style.setProperty(UNSTUCK, 'auto');

/** The place of an element held by `frozenPlace`. */
export const frozenAt = (left: number) => ({ [LEFT]: `${left}px` });

/** The style of a column's own box, whether it is frozen or not. */
export function frozenColumnStyle(
  { lefts, boundary }: FrozenColumns,
  id: string
): Record<string, string> {
  const left = lefts.get(id);
  if (left === undefined) return {};
  return {
    ...frozenAt(left),
    // The one separator a reader sees: what scrolls is cut there.
    ...(boundary === id && { [COLUMN_DIVIDER]: 'initial' }),
  };
}

/**
 * A header cell's own box. Its resize handle runs over the next one, and
 * every handle of the scrolling columns stays under the frozen cells.
 */
export const frozenHeaderStyle = (frozen: FrozenColumns, id: string) => {
  const at = [...frozen.lefts.keys()].indexOf(id);
  return {
    display: 'flex',
    ...frozenColumnStyle(frozen, id),
    ...(at >= 0 && { zIndex: `${frozen.lefts.size - at + 1}` }),
  };
};

type HorizontalRect = { left: number; right: number };

/**
 * The columns a dragged one may land on, where the drag measured them. That
 * measure moves with the scroll and a frozen column does not, so it is put
 * back by `scrolled`; a column passing under the frozen ones is no target.
 */
export function dropRects<Rect extends HorizontalRect>(
  rects: ReadonlyMap<string, Rect>,
  { lefts }: FrozenColumns,
  scrolled: number
): Map<string, Rect> {
  const frozenEnd = Math.max(
    ...[...rects].map(([id, { right }]) => (lefts.has(id) ? right : -Infinity))
  );
  const targets = new Map<string, Rect>();
  for (const [id, rect] of rects) {
    if (lefts.has(id)) targets.set(id, shiftRect(rect, scrolled));
    else if ((rect.left + rect.right) / 2 - scrolled > frozenEnd)
      targets.set(id, rect);
  }
  return targets;
}

export const shiftRect = <Rect extends HorizontalRect>(
  rect: Rect,
  x: number
): Rect => ({ ...rect, left: rect.left + x, right: rect.right + x });

/**
 * "Freeze up to this column" and "Unfreeze columns" in a table column's menu,
 * after "Wrap text" (ADR 0070): like it, they write this view only. Every
 * column can undo what is frozen, the boundary itself has nothing to add. A
 * view drawn in place of another stores nothing, so it offers neither.
 */
export const freezeConfig = (
  view: TableSingleView,
  columnId: string,
  wording: Wording,
  /** The phone's title is frozen without anyone's choice. */
  frozenByDefault = false
) =>
  menu.dynamic(() => {
    if (view.shownAsFallback$.value) return [];
    const frozen = view.frozenProperties$.value;
    return [
      menu.action({
        name: wording(DATA_VIEW_PROPERTY_FREEZE_UP_TO),
        prefix: PinIcon(),
        hide: () => frozen?.at(-1)?.id === columnId,
        select: () => view.freezeThrough(columnId),
        testId: 'dv-column-freeze',
      }),
      menu.action({
        name: wording(DATA_VIEW_PROPERTY_UNFREEZE),
        prefix: UnpinIcon(),
        hide: () => !(frozen ? frozen.length > 0 : frozenByDefault),
        select: () => view.freezeThrough(null),
        testId: 'dv-column-unfreeze',
      }),
    ];
  });
