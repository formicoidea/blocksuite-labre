import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import type { NoteBlockModel, TableBlockModel } from '@labre/affine/model';
import { NoteDisplayMode } from '@labre/affine/model';
import type { LitElement } from 'lit';
import { userEvent } from 'vitest/browser';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { wait } from '../utils/common.js';
import { deepQueryAll } from '../utils/deep-query.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { pointerDown, pointerMoveTo, pointerUp } from '../utils/pointer.js';
import { setupEditor } from '../utils/setup.js';

/**
 * **A simple table placed from the canvas note menu.**
 *
 * It is a note around the table the slash menu inserts, with nothing of the
 * note showing. What this pins: the same click or drag as the other entries, a
 * single undo step, a table never cut by the box a short drag drew, and no
 * entry where a table could not be displayed or written.
 */

const CANVAS = '[data-table-canvas]';

describe('a table from the note menu', () => {
  let edgeless!: EdgelessRootBlockComponent;

  async function moveTo(x: number, y: number) {
    const { viewport } = edgeless.gfx;
    const root = edgeless.getBoundingClientRect();
    const [viewX, viewY] = viewport.toViewCoord(x, y);
    await pointerMoveTo(
      CANVAS,
      (viewport.left + viewX - root.left) / root.width,
      (viewport.top + viewY - root.top) / root.height,
      3
    );
  }

  async function openMenu() {
    deepQueryAll(document.body, '.note-root')[0]!.click();
    await wait(50);
  }

  const menu = () =>
    deepQueryAll(
      document.body,
      'edgeless-note-menu'
    )[0] as unknown as LitElement & { edgeless: unknown };
  const entry = () =>
    deepQueryAll(document.body, 'edgeless-tool-icon-button').find(
      button => (button as { tooltip?: unknown }).tooltip === 'Table'
    );
  const notes = () => doc.getModelsByFlavour('affine:note') as NoteBlockModel[];

  async function pick() {
    await openMenu();
    entry()!.click();
    await wait(50);
    expect(entry()).toHaveProperty('active', true);
  }

  /** The note placed, checked, with its table. */
  function placed() {
    expect(notes()).toHaveLength(1);
    const [note] = notes();
    expect(note!.props.background).toBe('transparent');
    expect(note!.props.displayMode).toBe(NoteDisplayMode.EdgelessOnly);
    expect(note!.children.map(child => child.flavour)).toEqual([
      'affine:table',
    ]);
    const { props } = note!.children[0] as TableBlockModel;
    expect(Object.keys(props.rows)).toHaveLength(2);
    expect(Object.keys(props.columns)).toHaveLength(2);
    expect(props.headerRow).toBeFalsy();
    expect(props.headerColumn).toBeFalsy();
    return note!;
  }

  async function expectOneStep() {
    doc.undo();
    await wait(50);
    expect(notes()).toEqual([]);
    expect(edgeless.gfx.surface!.elementModels).toHaveLength(1);
    doc.redo();
    await wait(50);
    placed();
  }

  /** A gesture right before, within the capture window. */
  const earlier = () =>
    edgeless.gfx.surface!.addElement({
      type: 'shape',
      xywh: '[2000,0,100,100]',
    });

  beforeEach(async () => {
    sessionStorage.removeItem('blocksuite:prop:record');
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    window.editor.parentElement!.style.height = '700px';
    edgeless.dataset.tableCanvas = '';
    await wait(100);
    edgeless.gfx.viewport.setViewport(1, [0, 0]);
    doc.resetHistory();
    return cleanup;
  });

  afterEach(() => {
    doc.readonly = false;
    vi.restoreAllMocks();
  });

  test('clicked down', async () => {
    await pick();
    await moveTo(-200, -150);
    earlier();
    await pointerDown();
    await pointerUp();
    await wait(200);

    const note = placed();
    expect(note.elementBound.w).toBe(498);
    await expectOneStep();
  });

  test('one click then types in a cell', async () => {
    await pick();
    await moveTo(-200, -150);
    await pointerDown();
    await pointerUp();
    await wait(200);
    await userEvent.click(deepQueryAll(edgeless, 'affine-table rich-text')[0]!);
    await userEvent.keyboard('Name');
    await wait(50);
    const { props } = placed().children[0] as TableBlockModel;
    expect(
      Object.values(props.cells).map(cell => cell.text.toString())
    ).toEqual(['Name', '', '', '']);
  });

  test('drawn, and never shorter than the table', async () => {
    await pick();
    await moveTo(-200, -150);
    earlier();
    await pointerDown();
    await moveTo(-100, -100);
    await moveTo(400, -50);
    await pointerUp();
    await wait(200);

    const note = placed();
    expect(note.elementBound.w).toBeCloseTo(600, 0);
    expect(note.props.edgeless.collapse).toBeFalsy();
    const table = deepQueryAll(edgeless, 'affine-table table')[0]!;
    expect(note.elementBound.h).toBeGreaterThan(table.offsetHeight);
    await expectOneStep();
  });

  test('locked before the release, nothing is written', async () => {
    const logged = vi.spyOn(console, 'error');
    await pick();
    await moveTo(-200, -150);
    await pointerDown();
    await moveTo(100, 100);
    doc.readonly = true;
    await pointerUp();
    await wait(100);
    expect(notes()).toEqual([]);
    expect(doc.canUndo).toBe(false);
    expect(logged).not.toHaveBeenCalled();
  });

  test('no entry on a read-only page', async () => {
    await openMenu();
    expect(entry()).toBeDefined();
    const opened = menu();
    doc.readonly = true;
    await wait(50);
    expect(menu(), 'the toolbar goes, and its menu with it').toBeUndefined();
    // Even drawn again, it does not offer the table.
    document.body.append(opened);
    opened.requestUpdate();
    await opened.updateComplete;
    expect(menu()).toBe(opened);
    expect(entry()).toBeUndefined();
    opened.remove();
  });

  test('no entry where the table block has no view', async () => {
    await openMenu();
    const { std } = edgeless;
    menu().edgeless = {
      std: Object.create(std, {
        getOptional: {
          value: (id: { variant?: unknown }) =>
            id.variant === 'affine:table' ? null : std.getOptional(id as never),
        },
      }),
    };
    await menu().updateComplete;
    expect(entry()).toBeUndefined();
  });
});
