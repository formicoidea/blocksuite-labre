/**
 * The built-in "Slides" masks, inserted for real through the canvas's
 * template job, the way the Templates panel inserts them.
 *
 * What it would have caught:
 * - a mask whose frame lands without its members (the template job's frame
 *   path, deferred after the surface elements, not remapping
 *   `childElementIds`), or with members painted outside it;
 * - a slide number that is not the inserted frame's rank in the deck;
 * - a mask whose snapshot the job refuses (a malformed frame block);
 * - a table mask whose table is not painted where the slide keeps its place
 *   (the insets `consts.ts` restates from the note's and the table's CSS), or
 *   whose second insertion shares a block with the first.
 */
import {
  createTemplateJob,
  templateManagerFor,
} from '@labre/affine/gfx/template';
import type {
  FrameBlockModel,
  NoteBlockModel,
  ShapeElementModel,
  TableBlockModel,
} from '@labre/affine/model';
import { Bound } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier, type GfxModel } from '@labre/std/gfx';
import { Text } from '@labre/store';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock, getSurface } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

const frames = () =>
  window.doc.getModelsByFlavour('affine:frame') as FrameBlockModel[];

describe('slide masks', () => {
  let std!: BlockStdScope;

  beforeEach(async () => {
    const cleanup = await setupEditor('edgeless');
    std = getDocRootBlock(window.doc, window.editor, 'edgeless').std;
    return cleanup;
  });

  /** Insert the mask named `name` and return its new frame. */
  async function insert(name: string) {
    const known = new Set(frames().map(f => f.id));
    const mask = (await templateManagerFor(std).list('Slides')).find(
      t => t.name === name
    )!;
    const job = createTemplateJob(std, mask.type);
    await job.insertTemplate(mask.localize!(std));
    mask.afterInsert?.(std, job.insertedElementIds);
    await wait(200);
    return frames().find(f => !known.has(f.id))!;
  }

  test('every mask inserts one 16:9 frame holding its elements', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const masks = await templateManagerFor(std).list('Slides');
    expect(masks.length).toBeGreaterThan(0);

    for (const mask of masks) {
      const known = new Set(frames().map(f => f.id));
      const job = createTemplateJob(std, mask.type);
      await job.insertTemplate(mask.localize?.(std) ?? mask.content);
      mask.afterInsert?.(std, job.insertedElementIds);
      await wait();

      const added = frames().filter(f => !known.has(f.id));
      expect(added, mask.name).toHaveLength(1);
      const frame = added[0]!;
      const box = Bound.deserialize(frame.xywh);
      expect([box.w, box.h], mask.name).toEqual([1600, 900]);
      expect(frame.props.title.toString(), mask.name).toBe(mask.name);

      // The frame owns exactly what was inserted, all of it inside it: the
      // elements, and the note of a table.
      const notes = frame.childIds.filter(
        id => window.doc.getModelById(id)?.flavour === 'affine:note'
      );
      expect(notes.length, mask.name).toBe(mask.requiresBlock ? 1 : 0);
      expect([...frame.childIds].sort(), mask.name).toEqual(
        [...job.insertedElementIds, ...notes].sort()
      );
      for (const id of frame.childIds) {
        const element = (surface.getElementById(id) ??
          window.doc.getModelById(id)) as GfxModel | null;
        expect(element, `${mask.name} / ${id}`).toBeTruthy();
        const inner = Bound.deserialize(element!.xywh);
        // A connector's bound carries its stroke; a unit of slack.
        expect(box.expand(4).contains(inner), `${mask.name} / ${id}`).toBe(
          true
        );
      }
    }
  });

  test('the funnel is stacked polygon bands', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const frame = await insert('Funnel');
    const bands = frame.childIds
      .map(id => surface.getElementById(id) as ShapeElementModel)
      .filter(element => element.shapeType === 'polygon');
    expect(bands.map(band => band.text?.toString())).toEqual([
      'Step 1',
      'Step 2',
      'Step 3',
      'Step 4',
    ]);
    for (const band of bands) expect(band.vertices).toHaveLength(4);
  });

  test('a table mask holds a real table, painted where the slide keeps its place', async () => {
    const tableIn = (frame: FrameBlockModel) => {
      const note = frame.childIds
        .map(id => window.doc.getModelById(id))
        .find(model => model?.flavour === 'affine:note') as NoteBlockModel;
      return { note, table: note.children[0] as TableBlockModel };
    };
    const first = await insert('Data table');
    const second = await insert('Data table');
    const a = tableIn(first);
    const b = tableIn(second);

    // Two insertions, two tables: no block shared, and an edit stays home.
    expect(
      new Set([
        first.id,
        second.id,
        a.note.id,
        b.note.id,
        a.table.id,
        b.table.id,
      ]).size
    ).toBe(6);
    const cell = 'r1:c1';
    expect(b.table.props.cells[cell]!.text.toString()).toBe('0');
    window.doc.transact(() => {
      a.table.props.cells[cell]!.text = new Text('42');
    });
    await wait();
    expect(a.table.props.cells[cell]!.text.toString()).toBe('42');
    expect(b.table.props.cells[cell]!.text.toString()).toBe('0');

    // Painted inside its frame, on the slide's margins (96 and 1504).
    const host = window.editor.host!;
    const zoom = std.get(GfxControllerIdentifier).viewport.zoom;
    const frameRect = host.view.getBlock(first.id)!.getBoundingClientRect();
    const painted = host.view.getBlock(a.table.id)!.querySelector('tbody')!;
    expect(painted.textContent).toContain('42');
    const rect = painted.getBoundingClientRect();
    const slack = 4;
    const left = (rect.left - frameRect.left) / zoom;
    const right = (rect.right - frameRect.left) / zoom;
    expect(Math.abs(left - 96)).toBeLessThan(slack);
    expect(right).toBeLessThan(1504 + slack);
    expect(right).toBeGreaterThan(1504 - 12);
    expect((rect.bottom - frameRect.top) / zoom).toBeLessThan(768);

    // Canvas-only: the page view gains no table.
    expect(a.note.props.displayMode).toBe('edgeless');
  });

  test('the slide number is the frame rank in the deck', async () => {
    const surface = getSurface(window.doc, window.editor).model;
    const [cover, agenda] = await templateManagerFor(std).list('Slides');

    for (const mask of [cover!, agenda!]) {
      const job = createTemplateJob(std, mask.type);
      await job.insertTemplate(mask.content);
      mask.afterInsert?.(std, job.insertedElementIds);
      await wait();
      const numberId = job.insertedElementIds.at(-1)!;
      const number = surface.getElementById(numberId) as unknown as {
        text: { toString(): string };
      };
      // The rank in presentation order, as the frame manager sorts frames.
      // ponytail: which rank that is depends on the inserted frame's
      // `presentationIndex`; once the template job keys it after the last
      // frame, this is always `frames().length`.
      const ordered = [...frames()].sort((a, b) =>
        (a.props.presentationIndex || '\uffff') <
        (b.props.presentationIndex || '\uffff')
          ? -1
          : 1
      );
      const own = ordered.findIndex(f => f.childIds.includes(numberId));
      expect(own).toBeGreaterThanOrEqual(0);
      expect(number.text.toString()).toBe(String(own + 1));
    }
  });
});
