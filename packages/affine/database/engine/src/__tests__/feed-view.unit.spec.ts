import { signal } from '@preact/signals-core';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { coreEffects } from '../core/effect.js';
import type { FilterGroup } from '../core/filter/types.js';
import type { PropertyMetaConfig } from '../core/property/property-config.js';
import type { ViewManager } from '../core/view-manager/view-manager.js';
import { propertyPresetsEffects } from '../property-presets/effect.js';
import { propertyPresets } from '../property-presets/index.js';
import {
  type FeedRowContent,
  FeedRowContentProvider,
  type FeedRowContentReader,
  feedBodyFromBlocks,
  type FeedSourceBlock,
} from '../view-presets/feed/content.js';
import { FeedSingleView } from '../view-presets/feed/define.js';
import { feedEffects } from '../view-presets/feed/effect.js';
import { feedViewMeta } from '../view-presets/feed/renderer.js';
import {
  FEED_EXCERPT_BLOCKS,
  FeedViewUILogic,
} from '../view-presets/feed/feed-view.js';
import {
  FEED_PAGE_SIZE,
  resetFeedReadingStates,
} from '../view-presets/feed/reading-state.js';
import type { FlatViewDataType } from '../view-presets/flat/flat-view-manager.js';

/**
 * The feed preset (Dashboard V3, lot E): one post per row the view shows,
 * its page's first lines read through the host's reader, unfolded in place,
 * opened whole, discussed through the row's discussion, paged without
 * duplicates, walked with the keyboard, and found again on return.
 *
 * What it would have caught:
 * - a post for a row the view's filter or the source's rights leave out (the
 *   recette: two rows pass the filter, a guest reads one: two posts, one);
 * - a page the reader cannot read drawing anything but its title, or telling
 *   a refusal from an empty page (PRD A4);
 * - an excerpt kept after its row left the view;
 * - unfolding, paging, reading or opening writing to the view or a cell
 *   (no read receipt, no count of views: PO decision 1);
 * - "Load more" drawing a post twice;
 * - Page Down, Enter or a return from a page losing the reader's post.
 */

beforeAll(() => {
  if (!customElements.get('uni-lit')) coreEffects();
  if (!customElements.get('affine-database-text-cell')) {
    propertyPresetsEffects();
  }
  if (!customElements.get('dv-feed-view-ui')) feedEffects();
});

afterEach(() => {
  document.body.innerHTML = '';
  resetFeedReadingStates();
});

const metas: Record<string, PropertyMetaConfig> = {
  // No title preset lives in this package: the text cell stands in for it.
  title: propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig,
  text: propertyPresets.textPropertyConfig as unknown as PropertyMetaConfig,
};

const notFirst: FilterGroup = {
  type: 'group',
  op: 'and',
  conditions: [
    {
      type: 'filter',
      left: { type: 'ref', name: 'note' },
      function: 'isNot',
      args: [{ type: 'literal', value: 'first' }],
    },
  ],
};

/** The three rows most cases draw. */
const ROWS = ['r1', 'r2', 'r3'];
/** A body twice the folded excerpt. */
const LONG_BLOCKS = FEED_EXCERPT_BLOCKS * 2;
/** Rows past the first page, for paging and returning. */
const BEYOND_FIRST_PAGE = 5;
const MANY_ROWS = Array.from(
  { length: FEED_PAGE_SIZE + BEYOND_FIRST_PAGE },
  (_, index) => `r${index + 1}`
);
const POSTED_AT = Date.parse('2026-12-14T00:00:00.000Z');
/** Rounds of timers and Lit updates before the view is settled. */
const SETTLE_PASSES = 4;

const LONG_BODY: FeedRowContent = {
  blocks: Array.from({ length: LONG_BLOCKS }, (_, index) => ({
    text: `Paragraph ${index + 1}`,
  })),
};

function setup(
  options: {
    rows?: string[];
    filter?: FilterGroup;
    reader?: FeedRowContentReader | null;
    discuss?: boolean;
  } = {}
) {
  const rows = signal(options.rows ?? ROWS);
  const properties = signal(['title', 'note']);
  const types: Record<string, string> = { title: 'title', note: 'text' };
  const values = new Map<string, unknown>([
    ['r1:title', 'Alpha'],
    ['r1:note', 'first'],
    ['r2:title', 'Bravo'],
    ['r2:note', 'second'],
    ['r3:title', 'Charlie'],
  ]);
  const viewData = signal<FlatViewDataType>({
    id: 'view-1',
    name: 'Feed',
    mode: 'feed',
    columns: properties.value.map(id => ({ id, hide: false })),
    filter: options.filter ?? { type: 'group', op: 'and', conditions: [] },
  });
  const viewDataUpdate = vi.fn();
  const cellValueChange = vi.fn();
  const reader =
    options.reader === undefined
      ? vi.fn<FeedRowContentReader>(async ({ rowId }) => ({
          blocks: [{ text: `Body of ${rowId}` }],
          author: 'Léa Martin',
          date: POSTED_AT,
        }))
      : options.reader;
  const readonly$ = signal(false);
  const dataSource = {
    rows$: rows,
    properties$: properties,
    readonly$,
    featureFlags$: signal({
      enable_number_formatting: false,
      enable_table_virtual_scroll: false,
    }),
    viewDataGet: () => viewData.value,
    viewDataUpdate,
    cellValueGet: (rowId: string, propertyId: string) =>
      values.get(`${rowId}:${propertyId}`),
    cellValueChange,
    rowAdd: vi.fn(),
    propertyTypeGet: (id: string) => types[id],
    propertyNameGet: (id: string) => id,
    propertyDataGet: () => ({}),
    propertyReadonlyGet: () => false,
    propertyMetaGet: (type: string) => metas[type],
    serviceGet: (key: unknown) =>
      key === FeedRowContentProvider ? reader : null,
    cellStatus: () => 'ready',
    // As the block's once the preset is registered: `feed` draws as a feed.
    viewMetaGet: () => feedViewMeta,
  };
  const manager = { dataSource, readonly$ } as unknown as ViewManager;
  const view = new FeedSingleView(manager, 'view-1');
  const openDetailPanel = vi.fn();
  const discussRow = vi.fn();
  const root = {
    config: {
      headerWidget: undefined,
      ...(options.discuss ? { discussRow } : {}),
    },
    openDetailPanel,
  };
  return {
    view,
    root,
    rows,
    reader,
    viewDataUpdate,
    cellValueChange,
    openDetailPanel,
    discussRow,
  };
}

type FeedElement = HTMLElement & { updateComplete: Promise<boolean> };

async function mount(context: ReturnType<typeof setup>) {
  const logic = new FeedViewUILogic(context.root as never, context.view);
  const ui = document.createElement('dv-feed-view-ui') as FeedElement & {
    logic: FeedViewUILogic;
  };
  ui.logic = logic;
  document.body.append(ui);
  await settle(ui);
  return ui;
}

/** Waits for the reader's answers and every Lit element under the view. */
async function settle(root: Element) {
  const pass = async () => {
    await new Promise(resolve => setTimeout(resolve, 0));
    await Promise.all(
      [root, ...root.querySelectorAll('*')]
        .map(
          el =>
            (el as Partial<{ updateComplete: Promise<boolean> }>).updateComplete
        )
        .filter(Boolean)
    );
  };
  await Array.from({ length: SETTLE_PASSES }).reduce<Promise<void>>(
    previous => previous.then(pass),
    Promise.resolve()
  );
}

const posts = (ui: Element) =>
  [...ui.querySelectorAll<HTMLElement>('[data-testid="dv-feed-post"]')].map(
    post => post.dataset.rowId
  );

const post = (ui: Element, rowId: string) => {
  const found = [
    ...ui.querySelectorAll<HTMLElement>('[data-testid="dv-feed-post"]'),
  ].find(element => element.dataset.rowId === rowId);
  if (!found) throw new Error(`no post for ${rowId}`);
  return found;
};

const press = (
  target: HTMLElement,
  key: string,
  init: KeyboardEventInit = {}
) =>
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, ...init })
  );

describe('the feed preset', () => {
  it('draws one post per row the view shows, as a table lists them', async () => {
    const member = await mount(setup({ filter: notFirst }));
    expect(posts(member)).toEqual(['r2', 'r3']);
    document.body.innerHTML = '';
    // The guest's source answers only the rows they may read.
    const guest = await mount(setup({ filter: notFirst, rows: ['r1', 'r2'] }));
    expect(posts(guest)).toEqual(['r2']);
    const feed = guest.querySelector('[role="feed"]');
    expect(feed?.getAttribute('aria-label')).toBe('Feed');
    expect(post(guest, 'r2').getAttribute('aria-setsize')).toBe('1');
  });

  it('draws the title, the visible properties and the page read by the host', async () => {
    const context = setup();
    const ui = await mount(context);
    const first = post(ui, 'r1');
    expect(
      first.querySelector('[data-testid="dv-feed-title"]')?.textContent
    ).toContain('Alpha');
    expect(first.querySelector('[data-property-id="note"]')).not.toBeNull();
    expect(
      first.querySelector('[data-testid="dv-feed-body"]')?.textContent
    ).toContain('Body of r1');
    const byline = first.querySelector('[data-testid="dv-feed-byline"]');
    expect(byline?.textContent).toContain('Léa Martin');
    expect(byline?.querySelector('time')?.getAttribute('datetime')).toBe(
      '2026-12-14T00:00:00.000Z'
    );
    expect(context.reader).toHaveBeenCalledTimes(ROWS.length);
  });

  it('keeps the title alone for a page it cannot read, refused or failing alike', async () => {
    const reader = vi.fn<FeedRowContentReader>(async ({ rowId }) => {
      if (rowId === 'r2') throw new Error('network');
      return rowId === 'r1' ? null : { blocks: [] };
    });
    const ui = await mount(setup({ reader }));
    const drawn = ROWS.map(rowId => post(ui, rowId));
    drawn.forEach(element => {
      expect(
        element.querySelector('[data-testid="dv-feed-title"]')
      ).not.toBeNull();
      expect(element.querySelector('[data-testid="dv-feed-body"]')).toBeNull();
      expect(
        element.querySelector('[data-testid="dv-feed-byline"]')
      ).toBeNull();
      expect(
        element.querySelector('[data-testid="dv-feed-loading"]')
      ).toBeNull();
    });
    // Nothing tells the refusal (r1) from the failure (r2) or the empty page.
    const parts = (element: HTMLElement | undefined) =>
      [...(element?.querySelectorAll('[data-testid^="dv-"]') ?? [])].map(part =>
        part.getAttribute('data-testid')
      );
    expect(parts(drawn[0])).toEqual(parts(drawn[2]));
    expect(parts(drawn[1])).toEqual(parts(drawn[2]));
  });

  it('draws posts without excerpts when the host gives no reader', async () => {
    const ui = await mount(setup({ reader: null }));
    expect(posts(ui)).toEqual(['r1', 'r2', 'r3']);
    expect(ui.querySelector('[data-testid="dv-feed-body"]')).toBeNull();
    expect(ui.querySelector('[data-testid="dv-feed-loading"]')).toBeNull();
  });

  it('unfolds and folds a long page in place, writing nothing', async () => {
    const context = setup({
      rows: ['r1'],
      reader: vi.fn<FeedRowContentReader>(async () => LONG_BODY),
    });
    const ui = await mount(context);
    const body = () => ui.querySelector('[data-testid="dv-feed-body"]');
    const toggle = () =>
      ui.querySelector<HTMLButtonElement>('[data-testid="dv-feed-toggle"]');
    expect(body()?.querySelectorAll('p')).toHaveLength(FEED_EXCERPT_BLOCKS);
    expect(body()?.hasAttribute('data-folded')).toBe(true);
    expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
    expect(toggle()?.getAttribute('aria-controls')).toBe(body()?.id);
    expect(toggle()?.textContent?.trim()).toBe('Show more');

    toggle()?.click();
    await settle(ui);
    expect(body()?.querySelectorAll('p')).toHaveLength(LONG_BLOCKS);
    expect(body()?.hasAttribute('data-folded')).toBe(false);
    expect(toggle()?.getAttribute('aria-expanded')).toBe('true');
    expect(toggle()?.textContent?.trim()).toBe('Show less');

    toggle()?.click();
    await settle(ui);
    expect(body()?.querySelectorAll('p')).toHaveLength(FEED_EXCERPT_BLOCKS);
    expect(context.viewDataUpdate).not.toHaveBeenCalled();
    expect(context.cellValueChange).not.toHaveBeenCalled();
    expect(context.reader).toHaveBeenCalledTimes(1);
  });

  it('loads the rest a page at a time, never a post twice', async () => {
    const rows = MANY_ROWS;
    const ui = await mount(setup({ rows, reader: null }));
    expect(posts(ui)).toEqual(rows.slice(0, FEED_PAGE_SIZE));
    const more = ui.querySelector<HTMLButtonElement>(
      '[data-testid="dv-feed-load-more"]'
    );
    more?.click();
    await settle(ui);
    expect(posts(ui)).toEqual(rows);
    expect(new Set(posts(ui)).size).toBe(rows.length);
    expect(ui.querySelector('[data-testid="dv-feed-load-more"]')).toBeNull();
  });

  it('updates an initially empty post in place and releases its subscription when filtered out', async () => {
    const reader = vi.fn<FeedRowContentReader>(async () => ({ blocks: [] }));
    const context = setup({ reader });
    const ui = await mount(context);
    const card = post(ui, 'r2');
    const req = reader.mock.calls.find(([r]) => r.rowId === 'r2')?.[0];
    expect(card.querySelector('[data-testid="dv-feed-body"]')).toBeNull();
    req?.onChange?.({ blocks: [{ text: 'First words' }] });
    await settle(ui);
    expect(post(ui, 'r2')).toBe(card);
    expect(card.textContent).toContain('First words');
    expect(post(ui, 'r1').textContent).not.toContain('First words');
    req?.onChange?.({ blocks: [] });
    await settle(ui);
    expect(card.querySelector('[data-testid="dv-feed-body"]')).toBeNull();
    expect(reader).toHaveBeenCalledTimes(ROWS.length);
    context.rows.value = ['r1', 'r3'];
    await settle(ui);
    expect(req?.signal.aborted).toBe(true);
    expect(reader.mock.calls[0]?.[0].signal.aborted).toBe(false);
    context.rows.value = ROWS;
    await settle(ui);
    req?.onChange?.({ blocks: [{ text: 'Old answer' }] });
    await settle(ui);
    expect(post(ui, 'r2').textContent).not.toContain('Old answer');
    ui.remove();
    expect(reader.mock.calls.every(([request]) => request.signal.aborted)).toBe(
      true
    );
  });

  it('does not replace a live edit by a late stored answer', async () => {
    const reader = vi.fn<FeedRowContentReader>(async ({ onChange }) => {
      onChange?.({ blocks: [{ text: 'Just entered' }] });
      return { blocks: [{ text: 'Obsolete' }] };
    });
    const ui = await mount(setup({ rows: ['r1'], reader }));
    expect(ui.textContent).toContain('Just entered');
    expect(ui.textContent).not.toContain('Obsolete');
    reader.mock.calls[0]?.[0].onChange?.(null);
    await settle(ui);
    expect(ui.textContent).not.toContain('Just entered');
  });

  it('forgets a page once its row leaves the view', async () => {
    const context = setup();
    const ui = await mount(context);
    context.rows.value = ['r1', 'r3'];
    await settle(ui);
    expect(posts(ui)).toEqual(['r1', 'r3']);
    expect(ui.textContent).not.toContain('Body of r2');
    // Back in the view, the row is read anew, under the rights of now.
    context.rows.value = ROWS;
    await settle(ui);
    expect(context.reader).toHaveBeenCalledTimes(ROWS.length + 1);
  });

  it('walks the posts with the keyboard and opens one with Enter', async () => {
    const context = setup();
    const ui = await mount(context);
    const first = post(ui, 'r1');
    first.focus();
    press(first, 'PageDown');
    await settle(ui);
    expect(document.activeElement).toBe(post(ui, 'r2'));

    press(post(ui, 'r2'), 'End');
    await settle(ui);
    expect(document.activeElement).toBe(post(ui, 'r3'));

    press(post(ui, 'r3'), 'Home');
    await settle(ui);
    expect(document.activeElement).toBe(post(ui, 'r1'));

    // Inside a post, the arrows are the control's; Page Down still moves.
    const discuss = post(ui, 'r1').querySelector<HTMLElement>(
      '[data-testid="dv-flat-open"]'
    );
    discuss?.focus();
    press(discuss as HTMLElement, 'ArrowDown');
    expect(document.activeElement).toBe(discuss);

    press(post(ui, 'r1'), 'Enter');
    expect(context.openDetailPanel).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'r1', newTab: false })
    );
    expect(context.viewDataUpdate).not.toHaveBeenCalled();
  });

  it('opens a page from its title and finds the reader back at it', async () => {
    const rows = MANY_ROWS;
    const context = setup({ rows, reader: null });
    const ui = await mount(context);
    ui.querySelector<HTMLButtonElement>(
      '[data-testid="dv-feed-load-more"]'
    )?.click();
    await settle(ui);
    const target = rows[rows.length - 1] as string;
    post(ui, target)
      .querySelector<HTMLElement>('[data-testid="dv-feed-title"]')
      ?.click();
    expect(context.openDetailPanel).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: target })
    );

    // The page opened whole: the view is drawn anew when the reader returns.
    ui.remove();
    const back = await mount(context);
    expect(posts(back)).toContain(target);
    expect(document.activeElement).toBe(post(back, target));
  });

  it('discusses a post through the row discussion, offered only by a host that has one', async () => {
    const without = await mount(setup());
    expect(without.querySelector('[data-testid="dv-feed-discuss"]')).toBeNull();
    document.body.innerHTML = '';

    const context = setup({ discuss: true });
    const ui = await mount(context);
    post(ui, 'r2')
      .querySelector<HTMLButtonElement>('[data-testid="dv-feed-discuss"]')
      ?.click();
    expect(context.discussRow).toHaveBeenCalledWith(
      expect.objectContaining({ rowId: 'r2' })
    );
    expect(context.viewDataUpdate).not.toHaveBeenCalled();
    expect(context.cellValueChange).not.toHaveBeenCalled();
  });

  it('says the view is empty when no row passes', async () => {
    const ui = await mount(setup({ rows: [] }));
    expect(ui.querySelector('[role="feed"]')).toBeNull();
    expect(
      ui.querySelector('[data-testid="dv-feed-empty"]')?.textContent?.trim()
    ).toBe('No pages to show');
  });
});

describe('feedBodyFromBlocks', () => {
  const block = (
    flavour: string,
    text?: string,
    type?: string,
    children: FeedSourceBlock[] = []
  ): FeedSourceBlock => ({
    flavour,
    props: type ? { type } : {},
    text: text === undefined ? null : { toString: () => text },
    children,
  });

  it('reads the page text in order, its kinds kept, the rest left out', () => {
    const root = block('affine:page', 'The title', undefined, [
      block('affine:surface', undefined, undefined, [
        block('affine:paragraph', 'on the canvas only'),
      ]),
      block('affine:note', undefined, undefined, [
        block('affine:paragraph', 'Context', 'h2'),
        block('affine:paragraph', '  A first line.  '),
        block('affine:paragraph', '   '),
        block('affine:list', 'one', 'bulleted', [
          block('affine:list', 'nested', 'bulleted'),
        ]),
        block('affine:image'),
        block('affine:paragraph', 'Said', 'quote'),
        block('affine:code', 'let x = 1'),
      ]),
    ]);
    expect(feedBodyFromBlocks(root)).toEqual([
      { text: 'Context', kind: 'heading' },
      { text: 'A first line.' },
      { text: 'one', kind: 'list' },
      { text: 'nested', kind: 'list' },
      { text: 'Said', kind: 'quote' },
      { text: 'let x = 1', kind: 'code' },
    ]);
  });
});
