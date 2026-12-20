import { DefaultTool } from '@labre/affine/blocks/surface';
import {
  EditorSettingExtension,
  type FeaturedEntry,
  FeaturedExtension,
  revealFeaturedTarget,
  type ThreadMark,
  ThreadMarksExtension,
} from '@labre/affine/shared/services';
import type { NoteBlockModel } from '@labre/affine/model';
import { BlockSelection, TextSelection } from '@labre/std';
import { Text } from '@labre/store';
import { signal } from '@preact/signals-core';
import { userEvent } from 'vitest/browser';
import { afterEach, assert, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { addNote, getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/**
 * P6. The unit specs stub geometry. Only a mounted editor can show whether a
 * flag covers a discussion, moves on keyboard focus, or ignores the host's
 * blue across the widget's shadow boundary; and, from the second recette,
 * whether the hover handle hides the blue bar beside it, whether two nested
 * passages keep two reachable flags, and whether the canvas selection covers
 * a frame's discussion bubble.
 */
let cleanup: (() => void) | undefined;
afterEach(() => {
  cleanup?.();
  cleanup = undefined;
});

async function mount(mode: 'page' | 'edgeless') {
  const featured$ = signal<readonly FeaturedEntry[]>([]);
  const marks$ = signal<readonly ThreadMark[]>([]);
  cleanup = await setupEditor(mode, [
    FeaturedExtension({ featured$, feature: () => {} }),
    ThreadMarksExtension({ marks$, openThread: () => {} }),
  ]);
  return async (id: string) => {
    const page = mode === 'page';
    const root = page
      ? getDocRootBlock(window.doc, window.editor, 'page')
      : getDocRootBlock(window.doc, window.editor, 'edgeless');
    featured$.value = [
      {
        id: 'release',
        target: page
          ? { kind: 'blocks', blockIds: [id] }
          : { kind: 'frame', frameId: id },
      },
    ];
    const setCount = (count: number) => {
      marks$.value = [
        { targetType: 'block', targetId: id, count, unread: false },
      ];
    };
    setCount(12);
    const find = (widget: string, selector: string) => {
      const host = root.widgetComponents[widget] as HTMLElement | undefined;
      const element = host?.shadowRoot?.querySelector<HTMLElement>(selector);
      assert(element, selector);
      return element;
    };
    return vi.waitFor(
      () => ({
        setCount,
        flag: find(
          'affine-featured-marks-widget',
          '[data-testid="featured-mark"]'
        ),
        edge: find(
          'affine-featured-marks-widget',
          page ? '.featured-bar' : '.featured-frame'
        ),
        thread: find(
          'affine-thread-marks-widget',
          '[data-testid="thread-mark"]'
        ),
      }),
      { timeout: 5000 }
    );
  };
}

async function checkAppearance(
  flag: HTMLElement,
  edge: HTMLElement,
  paint: 'backgroundColor' | 'borderTopColor'
) {
  // Change the token while mounted to catch a hard-coded light theme.
  let shadow = 'none';
  for (const blue of ['rgb(37, 99, 235)', 'rgb(126, 167, 242)']) {
    window.editor.style.setProperty('--labre-featured-color', blue);
    expect(getComputedStyle(flag).color).toBe(blue);
    const style = getComputedStyle(edge);
    expect(style[paint]).toBe(blue);
    expect(style.boxShadow).not.toBe('none');
    expect(style.boxShadow).not.toBe(shadow);
    shadow = style.boxShadow;
    expect(style.animationName).toBe('none');
  }
  const before = flag.getBoundingClientRect();
  await userEvent.keyboard('{Shift}');
  flag.focus({ preventScroll: true });
  expect(flag.matches(':focus-visible')).toBe(true);
  expect(getComputedStyle(flag).outlineStyle).not.toBe('none');
  expect(flag.getBoundingClientRect().toJSON()).toEqual(before.toJSON());
}

test.each([12, 123456])(
  'the page flag clears a discussion of %i messages and the bar stays left',
  async count => {
    const mark = await mount('page');
    const id = window.doc.addBlock(
      'affine:paragraph',
      { text: new Text('Release on 15 January') },
      addNote(window.doc)
    );
    const { flag, edge, thread, setCount } = await mark(id);
    // Both widgets paint on animation frames. Wait for the flag to clear
    // the initial counter, then the wider counter after a live update.
    const clearOfCounter = () => {
      const current = thread.getBoundingClientRect();
      const rect = flag.getBoundingClientRect();
      expect(
        Math.max(rect.left - current.right, rect.top - current.bottom)
      ).toBeGreaterThan(0);
    };
    await vi.waitFor(clearOfCounter, { timeout: 5000 });
    if (count !== 12) {
      const initialWidth = thread.getBoundingClientRect().width;
      setCount(count);
      await vi.waitFor(
        () => {
          expect(thread.getBoundingClientRect().width).toBeGreaterThan(
            initialWidth
          );
          clearOfCounter();
        },
        { timeout: 5000 }
      );
    }
    const block = window.editor.std.view.getBlock(id);
    assert(block);
    const text = block.getBoundingClientRect();
    const bar = edge.getBoundingClientRect();
    const counter = thread.getBoundingClientRect();
    const badge = flag.getBoundingClientRect();
    expect(bar.right).toBeLessThan(text.left);
    expect(Math.abs(bar.top - text.top)).toBeLessThan(2);
    expect(Math.abs(bar.bottom - text.bottom)).toBeLessThan(2);
    expect(counter.left).toBeGreaterThanOrEqual(text.right);
    expect(badge.left).toBeGreaterThan(text.right);
    // Counts have no display cap. Only a long count can force the badge onto
    // the next line in this desktop layout.
    if (count === 12) {
      expect(Math.abs(badge.top - counter.top)).toBeLessThan(2);
    }
    expect(badge.right).toBeLessThanOrEqual(
      window.editor.getBoundingClientRect().right
    );
    await checkAppearance(flag, edge, 'backgroundColor');
    const style = getComputedStyle(flag);
    const ring =
      parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
    expect(
      Math.max(badge.left - counter.right, badge.top - counter.bottom)
    ).toBeGreaterThanOrEqual(ring);
  }
);

test('the frame flag sits outside the upper left corner, opposite the discussion', async () => {
  const mark = await mount('edgeless');
  const root = getDocRootBlock(window.doc, window.editor, 'edgeless');
  const id = window.doc.addBlock(
    'affine:frame',
    { title: new Text('Release'), xywh: '[0,0,320,180]' },
    getSurface(window.doc, window.editor).model.id
  );
  const viewport = root.gfx.viewport;
  viewport.setCenter(160, 90);
  const { flag, edge, thread } = await mark(id);
  const frame = edge.getBoundingClientRect();
  const badge = flag.getBoundingClientRect();
  const counter = thread.getBoundingClientRect();
  const [x, y] = viewport.toViewCoord(0, 0);
  expect(Math.abs(frame.left - (x + viewport.left))).toBeLessThan(2);
  expect(Math.abs(frame.top - (y + viewport.top))).toBeLessThan(2);
  expect(badge.right).toBeLessThan(frame.left);
  expect(frame.left - badge.right).toBeLessThan(badge.width);
  expect(Math.abs(badge.top - frame.top)).toBeLessThan(2);
  expect(Math.abs(counter.left + counter.width / 2 - frame.right)).toBeLessThan(
    2
  );
  await checkAppearance(flag, edge, 'borderTopColor');
});

const BLUE = 'rgb(37, 99, 235)';

/** A page whose passages are featured as given, its paragraphs by text. */
async function mountPassages(
  texts: string[],
  passages: (ids: string[]) => FeaturedEntry[],
  first: 'text' | 'h1' | 'list' = 'text'
) {
  const featured$ = signal<readonly FeaturedEntry[]>([]);
  const open = vi.fn<(id: string) => void>();
  cleanup = await setupEditor('page', [
    FeaturedExtension({ featured$, feature: () => {}, open }),
  ]);
  window.editor.style.setProperty('--labre-featured-color', BLUE);
  const note = addNote(window.doc);
  const ids = texts.map((text, index) => {
    const props = { text: new Text(text) };
    if (index === 0 && first === 'list') {
      const list = window.doc.addBlock('affine:list', props, note);
      window.doc.addBlock(
        'affine:paragraph',
        { text: new Text('Detail') },
        list
      );
      return list;
    }
    return window.doc.addBlock(
      'affine:paragraph',
      {
        ...props,
        type: index === 0 && first === 'h1' ? 'h1' : 'text',
      },
      note
    );
  });
  featured$.value = passages(ids);
  const root = getDocRootBlock(window.doc, window.editor, 'page');
  const shadow = (widget: string) => {
    const host = root.widgetComponents[widget] as HTMLElement | undefined;
    assert(host?.shadowRoot, widget);
    return host.shadowRoot;
  };
  return { ids, open, shadow, root };
}

/** Hover a block until the drag handle anchors it (it follows a frame late). */
async function hoverBlock(
  handle: HTMLElement & { anchorBlockId: { peek(): string | null } },
  id: string
) {
  for (let tries = 0; tries < 10; tries++) {
    await pointerMoveTo(`[data-block-id="${id}"]`, 0.3 + tries * 0.02, 0.5, 3);
    await wait(100);
    if (handle.anchorBlockId.peek() === id) return;
  }
  expect(handle.anchorBlockId.peek(), 'the handle anchors the block').toBe(id);
}

test.each(['text', 'h1', 'list'] as const)(
  'a featured group starting with %s has one handle on its blue bar',
  async first => {
    const { ids, shadow, root } = await mountPassages(
      ['Decision: ship on the 15th', 'Owner: Léa', 'Not featured'],
      ([a, b]) => [
        { id: 'group', target: { kind: 'blocks', blockIds: [a!, b!] } },
      ],
      first
    );
    const featured = shadow('affine-featured-marks-widget');
    const bar = await vi.waitFor(
      () => {
        const element = featured.querySelector<HTMLElement>('.featured-bar');
        assert(element);
        return element;
      },
      { timeout: 5000 }
    );
    const handle = root.widgetComponents['affine-drag-handle-widget'] as
      | (HTMLElement & { anchorBlockId: { peek(): string | null } })
      | undefined;
    assert(handle?.shadowRoot);
    const container = handle.shadowRoot.querySelector<HTMLElement>(
      '.affine-drag-handle-container'
    );
    const grabber = handle.shadowRoot.querySelector<HTMLElement>(
      '.affine-drag-handle-grabber'
    );
    assert(container && grabber);

    // Hovering the group's second line: one stroke over the whole group, the
    // bar's, in its blue. Never a grey stroke beside it (the recette capture).
    const sameStroke = () => {
      const a = grabber.getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      expect(Math.abs(a.left - b.left)).toBeLessThan(1.5);
      expect(Math.abs(a.width - b.width)).toBeLessThan(1.5);
      expect(Math.abs(a.top - b.top)).toBeLessThan(1.5);
      expect(Math.abs(a.bottom - b.bottom)).toBeLessThan(1.5);
    };
    await hoverBlock(handle, ids[1]!);
    await vi.waitFor(
      () => {
        expect(container.hasAttribute('data-featured')).toBe(true);
        expect(getComputedStyle(grabber).backgroundColor).toBe(BLUE);
        sameStroke();
      },
      { timeout: 5000 }
    );
    const restHalo = getComputedStyle(grabber).boxShadow;

    // On the handle itself: same stroke, a stronger halo, still draggable.
    await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.5, 3);
    await vi.waitFor(
      () => {
        expect(getComputedStyle(grabber).boxShadow).not.toBe('none');
        expect(getComputedStyle(grabber).boxShadow).not.toBe(restHalo);
        sameStroke();
      },
      { timeout: 5000 }
    );
    expect(getComputedStyle(container).cursor).toBe('grab');

    // An ordinary line keeps the ordinary handle.
    await hoverBlock(handle, ids[2]!);
    await vi.waitFor(
      () => {
        expect(container.hasAttribute('data-featured')).toBe(false);
        expect(getComputedStyle(grabber).backgroundColor).not.toBe(BLUE);
      },
      { timeout: 5000 }
    );
  }
);

test('a line featured inside a featured group keeps a flag of its own', async () => {
  const { open, shadow } = await mountPassages(
    ['Decision: ship on the 15th', 'Owner: Léa'],
    ([a, b]) => [
      { id: 'line', target: { kind: 'blocks', blockIds: [a!] } },
      { id: 'group', target: { kind: 'blocks', blockIds: [a!, b!] } },
    ]
  );
  const featured = shadow('affine-featured-marks-widget');
  const flags = await vi.waitFor(
    () => {
      const found = [
        ...featured.querySelectorAll<HTMLElement>(
          '[data-testid="featured-mark"]'
        ),
      ];
      expect(found).toHaveLength(2);
      return found;
    },
    { timeout: 5000 }
  );
  const [first, second] = flags.map(flag => flag.getBoundingClientRect());
  assert(first && second);
  const apart =
    first.bottom <= second.top ||
    second.bottom <= first.top ||
    first.right <= second.left ||
    second.right <= first.left;
  expect(apart, 'the two flags do not overlap').toBe(true);
  expect(featured.querySelectorAll('.featured-bar')).toHaveLength(2);
  // Each is reachable by a real click (nothing covers it) and opens its own.
  for (const flag of flags) {
    await userEvent.click(flag);
  }
  expect(open.mock.calls.map(([id]) => id).sort()).toEqual(['group', 'line']);
});

test('the discussion bubble of a featured frame stays above its selection', async () => {
  const mark = await mount('edgeless');
  const root = getDocRootBlock(window.doc, window.editor, 'edgeless');
  const id = window.doc.addBlock(
    'affine:frame',
    { title: new Text('Release'), xywh: '[0,0,320,180]' },
    getSurface(window.doc, window.editor).model.id
  );
  root.gfx.viewport.setCenter(160, 90);
  const { thread } = await mark(id);
  root.gfx.selection.set({ elements: [id], editing: false });
  await root.updateComplete;
  await vi.waitFor(
    () => {
      const selected = root.widgetComponents['edgeless-selected-rect'] as
        | HTMLElement
        | undefined;
      assert(
        selected?.shadowRoot?.querySelector('.affine-edgeless-selected-rect')
      );
      // Every widget layer is absolutely placed: the first of the two hosts
      // under the bubble's centre is the one painted on top.
      const rect = thread.getBoundingClientRect();
      const stack = document
        .elementsFromPoint(
          rect.left + rect.width / 2,
          rect.top + rect.height / 2
        )
        .map(element => element.tagName.toLowerCase());
      const bubble = stack.indexOf('affine-thread-marks-widget');
      expect(bubble).toBeGreaterThanOrEqual(0);
      expect(stack.indexOf('edgeless-selected-rect')).toBeGreaterThan(bubble);
      const outline = stack.indexOf('affine-featured-marks-widget');
      if (outline >= 0) expect(outline).toBeGreaterThan(bubble);
    },
    { timeout: 5000 }
  );
  await userEvent.click(thread);
});

/**
 * Recette P6, third pass: a passage featured from the canvas, in the note
 * holding the page's text, showed in the fil and nowhere in the note (the
 * widget dropped every target of blocks on the canvas). Its bar and flag
 * must follow the note's zoom and pan, and the way back must find it there.
 */
test('a passage in a canvas note keeps its bar and flag, and is revealed there', async () => {
  const featured$ = signal<readonly FeaturedEntry[]>([]);
  cleanup = await setupEditor('edgeless', [
    FeaturedExtension({ featured$, feature: () => {} }),
  ]);
  const root = getDocRootBlock(window.doc, window.editor, 'edgeless');
  const id = window.doc.addBlock(
    'affine:paragraph',
    { text: new Text('Release on 15 January') },
    addNote(window.doc)
  );
  const { viewport } = root.gfx;
  viewport.setViewport(1, [400, 50]);
  featured$.value = [
    { id: 'release', target: { kind: 'blocks', blockIds: [id] } },
  ];
  const widget = root.widgetComponents['affine-featured-marks-widget'] as
    | HTMLElement
    | undefined;
  assert(widget?.shadowRoot);
  const shadow = widget.shadowRoot;
  const marked = () => {
    const text = window.editor.std.view.getBlock(id)?.getBoundingClientRect();
    const bar = shadow.querySelector('.featured-bar')?.getBoundingClientRect();
    const badge = shadow
      .querySelector('[data-testid="featured-mark"]')
      ?.getBoundingClientRect();
    assert(text && bar && badge, 'the bar and the flag are drawn');
    expect(bar.right).toBeLessThan(text.left);
    expect(text.left - bar.right).toBeLessThan(text.height);
    expect(Math.abs(bar.top - text.top)).toBeLessThan(2);
    expect(Math.abs(bar.bottom - text.bottom)).toBeLessThan(2);
    // Left of the bar, opposite the discussion on the top-right corner.
    expect(badge.right).toBeLessThan(bar.left);
    expect(Math.abs(badge.top - text.top)).toBeLessThan(2);
  };
  await vi.waitFor(marked, { timeout: 5000 });
  viewport.setViewport(0.5, [900, 300]);
  await vi.waitFor(marked, { timeout: 5000 });

  // Far away, then back: fitted at 100% at most, and selected.
  viewport.setViewport(0.5, [5000, 5000]);
  await wait(50);
  expect(
    revealFeaturedTarget(window.editor.std, {
      kind: 'blocks',
      blockIds: [id],
    })
  ).toBe(true);
  expect(viewport.zoom).toBeLessThanOrEqual(1);
  await vi.waitFor(
    () => {
      const text = window.editor.std.view.getBlock(id)?.getBoundingClientRect();
      const shown = window.editor.getBoundingClientRect();
      assert(text);
      expect(text.left).toBeGreaterThanOrEqual(shown.left);
      expect(text.right).toBeLessThanOrEqual(shown.right);
      expect(text.top).toBeGreaterThanOrEqual(shown.top);
      expect(text.bottom).toBeLessThanOrEqual(shown.bottom);
      marked();
    },
    { timeout: 5000 }
  );
  expect(
    window.editor.std.selection.filter(BlockSelection).map(s => s.blockId)
  ).toEqual([id]);
});

/**
 * #905: in a canvas note, the handle of a featured line stayed grey on the
 * blue bar. `featuredPassage` answered in the page view alone, so in a note
 * the handle neither took the blue nor spanned, selected or dragged the
 * passage; and the bar kept a fixed 4px while the grabber scales with the
 * note's rendered zoom, so even a blue handle stood wider or narrower than
 * the bar at a zoom other than 100%. In a note of its own scale, the handle
 * left the bar once hovered: its padding followed the zoom alone.
 */
async function mountNotePassage(noteScale = 1) {
  const featured$ = signal<readonly FeaturedEntry[]>([]);
  cleanup = await setupEditor('edgeless', [
    FeaturedExtension({ featured$, feature: () => {} }),
    // The drag image reads the editor settings.
    EditorSettingExtension({ setting$: signal({}) }),
  ]);
  const root = getDocRootBlock(window.doc, window.editor, 'edgeless');
  root.std.event.active = true;
  window.editor.style.setProperty('--labre-featured-color', BLUE);
  const noteId = window.doc.addBlock(
    'affine:note',
    { xywh: '[0,0,400,200]', index: root.gfx.layer.generateIndex() },
    window.doc.root!
  );
  const note = window.doc.getModelById(noteId) as NoteBlockModel;
  window.doc.updateBlock(note, {
    edgeless: { ...note.props.edgeless, scale: noteScale },
  });
  const ids = ['Decision: ship on the 15th', 'Owner: Léa', 'Not featured'].map(
    text =>
      window.doc.addBlock('affine:paragraph', { text: new Text(text) }, noteId)
  );
  featured$.value = [
    { id: 'group', target: { kind: 'blocks', blockIds: [ids[0]!, ids[1]!] } },
  ];
  root.gfx.tool.setTool(DefaultTool);
  const handle = root.widgetComponents['affine-drag-handle-widget'] as
    | (HTMLElement & { anchorBlockId: { peek(): string | null } })
    | undefined;
  const featured = root.widgetComponents['affine-featured-marks-widget'] as
    | HTMLElement
    | undefined;
  assert(handle?.shadowRoot && featured?.shadowRoot);
  const container = handle.shadowRoot.querySelector<HTMLElement>(
    '.affine-drag-handle-container'
  );
  const grabber = handle.shadowRoot.querySelector<HTMLElement>(
    '.affine-drag-handle-grabber'
  );
  assert(container && grabber);
  const show = async (zoom: number) => {
    root.gfx.viewport.setZoom(zoom);
    // A scaled note pushes its lines down: keep them in view.
    root.gfx.viewport.setCenter(200, 100 + 200 * (noteScale - 1));
    root.gfx.selection.set({ elements: [noteId], editing: true });
    await root.updateComplete;
    await wait(100);
  };
  return {
    root,
    noteId,
    ids,
    handle,
    container,
    grabber,
    show,
    bar: () => featured.shadowRoot!.querySelector<HTMLElement>('.featured-bar'),
  };
}

test.each([
  [1, 1],
  [1.5, 1],
  [0.5, 1],
  [1, 1.5],
])(
  "in a canvas note at zoom %s, of scale %s, a featured group's handle lies on its bar",
  async (zoom, noteScale) => {
    const { ids, handle, container, grabber, show, bar } =
      await mountNotePassage(noteScale);
    await show(zoom);
    const onBar = () => {
      const drawn = bar();
      assert(drawn, 'the bar is drawn in the note');
      expect(container.hasAttribute('data-featured')).toBe(true);
      expect(getComputedStyle(grabber).backgroundColor).toBe(BLUE);
      const a = grabber.getBoundingClientRect();
      const b = drawn.getBoundingClientRect();
      expect(Math.abs(a.left - b.left)).toBeLessThan(1);
      expect(Math.abs(a.width - b.width)).toBeLessThan(1);
      expect(Math.abs(a.top - b.top)).toBeLessThan(1);
      expect(Math.abs(a.height - b.height)).toBeLessThan(1);
    };
    await hoverBlock(handle, ids[1]!);
    await vi.waitFor(onBar, { timeout: 5000 });
    // On the handle itself, it stays on the bar (its padding eases in).
    await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.5, 3);
    await wait(300);
    await vi.waitFor(onBar, { timeout: 5000 });
  }
);

test("in a canvas note, a featured group's handle selects and drags the whole group", async () => {
  const { root, noteId, ids, handle, show } = await mountNotePassage();
  await show(1);
  await hoverBlock(handle, ids[1]!);

  // A click on the handle selects the passage, not the hovered line alone.
  await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.5, 3);
  await wait(50);
  await pointerDown();
  await pointerUp();
  await vi.waitFor(
    () =>
      expect(
        root.std.selection.filter(BlockSelection).map(s => s.blockId)
      ).toEqual([ids[0], ids[1]]),
    { timeout: 5000 }
  );

  // Dragged out onto the canvas, the two lines leave together, in order.
  await root.updateComplete;
  await hoverBlock(handle, ids[1]!);
  await dragHandleOut(root, handle, noteId, ids);
});

/**
 * Drag the hovered handle out onto the canvas: the passage leaves together.
 * Pressed on the stroke's lower part, beside the second line, so the handle
 * stays anchored on that line (its centre lies on the first).
 */
async function dragHandleOut(
  root: ReturnType<typeof getDocRootBlock>,
  handle: { anchorBlockId: { peek(): string | null } },
  noteId: string,
  ids: string[]
) {
  await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.8, 3);
  await wait(50);
  expect(handle.anchorBlockId.peek(), 'pressed beside the second line').toBe(
    ids[1]
  );
  await pointerDown();
  root.dataset.gestureCanvas = 'current';
  await pointerMoveTo('[data-gesture-canvas="current"]', 0.85, 0.5, 12);
  await wait(50);
  await pointerUp();
  await vi.waitFor(
    () => {
      const created = window.doc
        .getModelsByFlavour('affine:note')
        .find(note => note.id !== noteId);
      assert(created, 'the drop wrapped the passage in a new note');
      expect(created.children.map(child => child.id)).toEqual([ids[0], ids[1]]);
      expect(
        window.doc.getModelById(noteId)?.children.map(child => child.id)
      ).toEqual([ids[2]]);
    },
    { timeout: 5000 }
  );
}

/**
 * #914: with the caret in a featured line, the handle and its drag covered
 * that line alone. The text selection outranked the passage as soon as it
 * held the hovered line, so a caret (or a range kept inside the passage)
 * split it. A selection reaching beyond the passage still wins.
 */
async function placeCaret(id: string) {
  await pointerMoveTo(`[data-block-id="${id}"] .inline-editor`, 0.3, 0.5, 3);
  await pointerDown();
  await pointerUp();
  await vi.waitFor(
    () =>
      expect(
        window.editor.std.selection.find(TextSelection)?.from.blockId
      ).toBe(id),
    { timeout: 5000 }
  );
}

function expectOnBar(
  container: HTMLElement,
  grabber: HTMLElement,
  bar: HTMLElement | null
) {
  assert(bar, 'the bar is drawn');
  expect(container.hasAttribute('data-featured')).toBe(true);
  const a = grabber.getBoundingClientRect();
  const b = bar.getBoundingClientRect();
  expect(Math.abs(a.left - b.left)).toBeLessThan(1);
  expect(Math.abs(a.width - b.width)).toBeLessThan(1);
  expect(Math.abs(a.top - b.top)).toBeLessThan(1);
  expect(Math.abs(a.bottom - b.bottom)).toBeLessThan(1);
}

async function mountPagePassage(first: 'text' | 'list' = 'text') {
  const { ids, shadow, root } = await mountPassages(
    ['Decision: ship on the 15th', 'Owner: Léa', 'Not featured'],
    ([a, b]) => [
      { id: 'group', target: { kind: 'blocks', blockIds: [a!, b!] } },
    ],
    first
  );
  const handle = root.widgetComponents['affine-drag-handle-widget'] as
    | (HTMLElement & { anchorBlockId: { peek(): string | null } })
    | undefined;
  assert(handle?.shadowRoot);
  const container = handle.shadowRoot.querySelector<HTMLElement>(
    '.affine-drag-handle-container'
  );
  const grabber = handle.shadowRoot.querySelector<HTMLElement>(
    '.affine-drag-handle-grabber'
  );
  assert(container && grabber);
  const bar = () =>
    shadow('affine-featured-marks-widget').querySelector<HTMLElement>(
      '.featured-bar'
    );
  await vi.waitFor(() => assert(bar()), { timeout: 5000 });
  return { ids, handle, container, grabber, bar };
}

test('a caret in a featured line keeps the handle on the whole passage', async () => {
  const { ids, handle, container, grabber, bar } = await mountPagePassage();
  await placeCaret(ids[1]!);
  // From another line: the handle reads the selection when it re-anchors.
  await hoverBlock(handle, ids[0]!);
  await hoverBlock(handle, ids[1]!);
  await vi.waitFor(() => expectOnBar(container, grabber, bar()), {
    timeout: 5000,
  });

  // Its click selects the passage, and a second one, from the same line,
  // clears it: the passage is one unit, not a first line and the rest.
  const selected = () =>
    window.editor.std.selection.filter(BlockSelection).map(s => s.blockId);
  const clickHandle = async () => {
    await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.8, 3);
    await wait(50);
    expect(handle.anchorBlockId.peek()).toBe(ids[1]);
    await pointerDown();
    await pointerUp();
  };
  await clickHandle();
  await vi.waitFor(() => expect(selected()).toEqual([ids[0], ids[1]]), {
    timeout: 5000,
  });
  await clickHandle();
  await vi.waitFor(() => expect(selected()).toEqual([]), { timeout: 5000 });
});

test('a click from a later line widens a block selection of the first line to the passage', async () => {
  const { ids, handle } = await mountPagePassage();
  // Escape turns the caret into a block selection of the first line alone.
  await placeCaret(ids[0]!);
  await userEvent.keyboard('{Escape}');
  const selected = () =>
    window.editor.std.selection.filter(BlockSelection).map(s => s.blockId);
  await vi.waitFor(() => expect(selected()).toEqual([ids[0]]), {
    timeout: 5000,
  });
  await hoverBlock(handle, ids[1]!);
  await pointerMoveTo('.affine-drag-handle-grabber', 0.5, 0.8, 3);
  await wait(50);
  expect(handle.anchorBlockId.peek()).toBe(ids[1]);
  await pointerDown();
  await pointerUp();
  await vi.waitFor(() => expect(selected()).toEqual([ids[0], ids[1]]), {
    timeout: 5000,
  });
});

test('in a canvas note, a caret in a featured line keeps the handle and the drag on the passage', async () => {
  const { root, noteId, ids, handle, container, grabber, show, bar } =
    await mountNotePassage();
  await show(1);
  await placeCaret(ids[1]!);
  // From another line: the handle reads the selection when it re-anchors.
  await hoverBlock(handle, ids[0]!);
  await hoverBlock(handle, ids[1]!);
  await vi.waitFor(() => expectOnBar(container, grabber, bar()), {
    timeout: 5000,
  });
  await dragHandleOut(root, handle, noteId, ids);
});

test("a range from a passage line's child stays inside the passage", async () => {
  // The first line is a list holding a child, Detail: a range starting there
  // resolves to Detail, which is the passage's as much as its list is.
  const { ids, handle, container, grabber, bar } =
    await mountPagePassage('list');
  const detail = window.doc.getModelById(ids[0]!)?.children[0]?.id;
  assert(detail);
  await pointerMoveTo(`[data-block-id="${detail}"] .inline-editor`, 0.3, 0.5);
  await pointerDown();
  await pointerMoveTo(`[data-block-id="${ids[1]}"] .inline-editor`, 0.5, 0.5);
  await pointerUp();
  await vi.waitFor(
    () => {
      const text = window.editor.std.selection.find(TextSelection);
      expect(text?.from.blockId).toBe(detail);
      expect(text?.to?.blockId).toBe(ids[1]);
    },
    { timeout: 5000 }
  );
  await hoverBlock(handle, ids[2]!);
  await hoverBlock(handle, ids[1]!);
  await vi.waitFor(() => expectOnBar(container, grabber, bar()), {
    timeout: 5000,
  });
});

test('a text selection reaching beyond the passage keeps the handle on the selection', async () => {
  const { ids, handle, grabber } = await mountPagePassage();
  // A real drag from the featured second line into the ordinary third one.
  await pointerMoveTo(`[data-block-id="${ids[1]}"] .inline-editor`, 0.3, 0.5);
  await pointerDown();
  await pointerMoveTo(`[data-block-id="${ids[2]}"] .inline-editor`, 0.5, 0.5);
  await pointerUp();
  await vi.waitFor(
    () =>
      expect(window.editor.std.selection.find(TextSelection)?.to?.blockId).toBe(
        ids[2]
      ),
    { timeout: 5000 }
  );
  await hoverBlock(handle, ids[0]!);
  await hoverBlock(handle, ids[1]!);
  const rectOf = (id: string) => {
    const block = window.editor.std.view.getBlock(id);
    assert(block);
    return block.getBoundingClientRect();
  };
  await vi.waitFor(
    () => {
      const stroke = grabber.getBoundingClientRect();
      expect(Math.abs(stroke.top - rectOf(ids[1]!).top)).toBeLessThan(2);
      expect(Math.abs(stroke.bottom - rectOf(ids[2]!).bottom)).toBeLessThan(2);
    },
    { timeout: 5000 }
  );
});
