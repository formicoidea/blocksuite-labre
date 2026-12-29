import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import {
  getCommandsForSurface,
  placeArtefact,
} from '@labre/affine/host-panels';
import {
  PageDropExtension,
  TelemetryExtension,
} from '@labre/affine/shared/services';
import type { ExtensionType } from '@labre/store';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { snapshotPageState } from '../utils/page-state.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { mountSecondEditor } from '../utils/second-editor.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **`placeArtefact`, a host's catalogue dropping an artefact on a canvas**
 * (ADR 0034, amendment of 2026-12-29), on real editors.
 *
 * What it would have caught: an artefact off the pointer once zoomed, two undo
 * steps for one drop, a write on a read-only document, one placed for a point
 * outside the canvas; and, with a page and a canvas mounted together, a drag
 * the page should refuse being taken by it, or the artefact landing in the
 * wrong document.
 */

const MOUNT_MS = 300;
const HALF_ZOOM = 0.5;
const INSIDE = { clientX: 320, clientY: 240 };
const OUTSIDE = { clientX: 320, clientY: 5000 };
const STEPS = 6;
/** Fractions of the box the row is dragged over. */
const HALF = 0.5;
const ON_BOARD = [0.4, 0.3] as const;

type Tracked = { name: string; props: object };

let tracked: Tracked[];
let restorePage: () => void;
let cleanup: () => void;

const telemetry = (): ExtensionType =>
  TelemetryExtension({
    track: (name, props) => tracked.push({ name, props: props as object }),
  });

const added = () => tracked.filter(e => e.name === 'FrameworkElementAdded');

beforeEach(() => {
  tracked = [];
  restorePage = snapshotPageState();
});

afterEach(() => {
  cleanup();
  restorePage();
});

const catalogue = (edgeless: EdgelessRootBlockComponent) =>
  getCommandsForSurface(edgeless.std, 'wardley', 'catalogue');

const componentCommand = (edgeless: EdgelessRootBlockComponent) =>
  catalogue(edgeless).find(c => c.id === 'wardley.addComponent')!;

/** The client centre of the glyph, which the command aims at the point. */
const centreOf = (edgeless: EdgelessRootBlockComponent) => {
  const { surface, viewport } = edgeless.gfx;
  const box = edgeless.std.host.getBoundingClientRect();
  const [glyph] = surface!.getElementsByType('wardleyNode');
  const [cx, cy] = glyph.elementBound.center;
  const [x, y] = viewport.toViewCoord(cx, cy);
  return { x: x + box.left, y: y + box.top };
};

describe('placeArtefact', () => {
  let edgeless: EdgelessRootBlockComponent;

  beforeEach(async () => {
    cleanup = await setupEditor('edgeless', [telemetry()]);
    window.editor.parentElement!.style.height = '700px';
    edgeless = getDocRootBlock(doc, editor, 'edgeless');
    doc.resetHistory();
    await wait(MOUNT_MS);
  });

  test.each([1, HALF_ZOOM])(
    'puts the artefact at the client point at zoom %d, selected, in one undo step',
    async zoom => {
      edgeless.gfx.viewport.setZoom(zoom);
      await wait(MOUNT_MS);
      const ids = placeArtefact(
        edgeless.std,
        componentCommand(edgeless),
        INSIDE
      );
      expect(ids.length).toBeGreaterThan(0);
      expect(edgeless.gfx.selection.selectedIds).toEqual(ids);
      const centre = centreOf(edgeless);
      expect(centre.x).toBeCloseTo(INSIDE.clientX, 0);
      expect(centre.y).toBeCloseTo(INSIDE.clientY, 0);
      expect(added(), 'reported once').toHaveLength(1);

      doc.undo();
      expect(edgeless.gfx.surface!.elementModels).toHaveLength(0);
      expect(doc.canUndo).toBe(false);
    }
  );

  test('a subsequent edit has its own undo step', () => {
    const [id] = placeArtefact(
      edgeless.std,
      componentCommand(edgeless),
      INSIDE
    );
    doc.addBlock('affine:note', {}, doc.root!.id);
    doc.undo();
    expect(edgeless.gfx.getElementById(id)).toBeTruthy();
    doc.undo();
    expect(edgeless.gfx.surface!.elementModels).toHaveLength(0);
    expect(doc.canUndo).toBe(false);
  });

  test('refuses, writing and reporting nothing: read-only, outside, a tool', () => {
    const command = componentCommand(edgeless);
    const link = catalogue(edgeless).find(c => c.kind === 'tool')!;
    expect(placeArtefact(edgeless.std, command, OUTSIDE)).toEqual([]);
    expect(placeArtefact(edgeless.std, link, INSIDE)).toEqual([]);
    doc.readonly = true;
    expect(placeArtefact(edgeless.std, command, INSIDE)).toEqual([]);
    doc.readonly = false;
    expect(edgeless.gfx.surface!.elementModels).toHaveLength(0);
    expect(doc.canUndo).toBe(false);
    expect(tracked).toEqual([]);
  });

  test('refuses in page mode, which shows no canvas', async () => {
    const command = componentCommand(edgeless);
    window.editor.switchEditor('page');
    await wait(MOUNT_MS);
    expect(placeArtefact(editor.std, command, INSIDE)).toEqual([]);
    expect(doc.canUndo).toBe(false);
  });

  test('refuses a point covered by a page in a second editor', async () => {
    const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
    doc.addBlock('affine:paragraph', {}, noteId);
    doc.resetHistory();
    const second = await mountSecondEditor(doc, 'page');
    try {
      await wait(MOUNT_MS);
      const box = second.editor.std.host
        .querySelector('affine-paragraph')!
        .getBoundingClientRect();
      const point = {
        clientX: box.left + box.width * HALF,
        clientY: box.top + box.height * HALF,
      };
      expect(
        document
          .elementFromPoint(point.clientX, point.clientY)
          ?.closest('editor-host')
      ).toBe(second.editor.std.host);
      // Mounting the note reports block usage before the drop.
      tracked = [];
      expect(
        placeArtefact(edgeless.std, componentCommand(edgeless), point)
      ).toEqual([]);
      expect(doc.canUndo).toBe(false);
      expect(tracked).toEqual([]);
    } finally {
      second.unmount();
    }
  });
});

describe('two editors at once: a page, and a canvas in a side panel', () => {
  const ARTEFACT = 'application/x-host-artefact';

  /** A row of a host's catalogue, dragged natively; `effects` as it ends. */
  const catalogueRow = (effects: string[]) => {
    const row = document.createElement('div');
    row.dataset.catalogueRow = '';
    row.draggable = true;
    row.textContent = 'Component';
    Object.assign(row.style, { position: 'fixed', left: '8px', bottom: '8px' });
    row.addEventListener('dragstart', event => {
      event.dataTransfer!.setData(ARTEFACT, 'wardley.addComponent');
      event.dataTransfer!.effectAllowed = 'copyMove';
    });
    row.addEventListener('dragend', event =>
      effects.push(event.dataTransfer!.dropEffect)
    );
    document.body.append(row);
    return row;
  };

  const dragRowTo = async (selector: string, fx: number, fy: number) => {
    await pointerMoveTo('[data-catalogue-row]', HALF, HALF, 1);
    await pointerDown();
    await pointerMoveTo(selector, fx, fy, STEPS);
    await pointerUp();
    await wait(MOUNT_MS);
  };

  test('the page refuses the drag, the canvas takes it at the point', async () => {
    // What a host registers on the editor that must refuse its catalogue.
    cleanup = await setupEditor('page', [
      PageDropExtension({
        verdict: ({ types }) =>
          types.includes(ARTEFACT) ? 'refuse' : 'ignore',
        drop: () => null,
      }),
    ]);
    const noteId = doc.addBlock('affine:note', {}, doc.root!.id);
    doc.addBlock('affine:paragraph', {}, noteId);
    doc.resetHistory();

    const board = window.collection.createDoc('doc:board').getStore();
    board.load(() => {
      const root = board.addBlock('affine:page', {});
      board.addBlock('affine:surface', {}, root);
    });
    board.resetHistory();
    // The page's extensions carry its refusal: the canvas answers for itself.
    const second = await mountSecondEditor(board, 'edgeless', {
      extensions: [
        telemetry(),
        PageDropExtension({ verdict: () => 'ignore', drop: () => null }),
      ],
    });
    await wait(MOUNT_MS);
    const effects: string[] = [];
    const row = catalogueRow(effects);
    try {
      const edgeless = getDocRootBlock(board, second.editor, 'edgeless');
      const command = componentCommand(edgeless);
      const drops: DragEvent[] = [];
      edgeless.std.host.addEventListener('drop', event => {
        event.preventDefault();
        drops.push(event);
        placeArtefact(edgeless.std, command, event);
      });
      let pageDrops = 0;
      editor.host!.addEventListener('drop', () => pageDrops++);

      await dragRowTo('affine-paragraph', HALF, HALF);
      expect(pageDrops, 'the browser fires no drop').toBe(0);
      expect(effects).toEqual(['none']);
      expect(doc.canUndo, 'the page is untouched').toBe(false);

      await dragRowTo('[data-testid="side-panel"] editor-host', ...ON_BOARD);
      expect(drops).toHaveLength(1);
      expect(edgeless.gfx.selection.selectedIds.length).toBeGreaterThan(0);
      const centre = centreOf(edgeless);
      expect(centre.x).toBeCloseTo(drops[0].clientX, 0);
      expect(centre.y).toBeCloseTo(drops[0].clientY, 0);
      expect(added()).toHaveLength(1);
      expect(doc.canUndo, 'still untouched').toBe(false);
      // The keyboard is the canvas's after the drop, not the page's.
      expect(edgeless.std.event.active).toBe(true);
      expect(editor.std.event.active).toBe(false);
      board.undo();
      expect(edgeless.gfx.surface!.elementModels).toHaveLength(0);
    } finally {
      row.remove();
      second.unmount();
      board.dispose();
    }
  });
});
