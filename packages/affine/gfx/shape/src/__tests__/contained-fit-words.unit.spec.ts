/**
 * A contained text shrinks until its widest word fits a line.
 *
 * `effectiveShapeFontSize` picked the largest size whose wrapped lines fit
 * the height, but the wrapper breaks a word longer than the line, so a
 * broken word passed: a 140px BPMN task at 18px painted « Command / er au /
 * fournisseur » (connector bench GF3, 08/12).
 *
 * What it would have caught:
 * - a contained font size at which a word is wider than the text area;
 * - a shrink applied to a text whose words already fit.
 *
 * @vitest-environment happy-dom
 */
import { ShapeElementModel, TextFitMode } from '@labre/affine-model';
import { beforeAll, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { effectiveShapeFontSize } from '../element-renderer/shape/utils.js';

/** The stubbed canvas measures a character as this share of the font size. */
const CHAR_EM = 0.65;
const FONT_SIZE = 18;
/** A BPMN task's default box: 100px of text width once padded. */
const TASK_W = 140;
const TASK_H = 80;

const sizeOf = (font: string) =>
  Number.parseFloat(font.split(' ').find(part => part.endsWith('px')) ?? '0');

beforeAll(() => {
  let current = '';
  const measureCtx = {
    get font() {
      return current;
    },
    set font(value: string) {
      current = value;
    },
    measureText: (text: string) => ({
      width: text.length * sizeOf(current) * CHAR_EM,
      fontBoundingBoxAscent: 12,
      fontBoundingBoxDescent: 4,
    }),
  };
  HTMLCanvasElement.prototype.getContext = (() =>
    measureCtx) as unknown as HTMLCanvasElement['getContext'];
});

function buildTask(words: string) {
  const doc = new Y.Doc();
  const yMap = new Y.Map<unknown>();
  doc.getMap<Y.Map<unknown>>('elements').set('task-1', yMap);
  const surface = {
    _decoratorState: { creating: false, deriving: false, skipField: false },
    store: { readonly: false, transact: (fn: () => void) => doc.transact(fn) },
  };
  const model = new ShapeElementModel({
    id: 'task-1',
    yMap,
    model: surface as never,
    stashedStore: new Map(),
    onChange: () => {},
  });
  model.xywh = `[0,0,${TASK_W},${TASK_H}]`;
  model.fontSize = FONT_SIZE;
  model.textFitMode = TextFitMode.Contained;
  model.text = new Y.Text(words);
  return model;
}

const textWidth = (model: ShapeElementModel) => TASK_W - model.padding[1] * 2;

describe('a contained shape text', () => {
  test('shrinks until « Commander » fits a line whole', () => {
    const task = buildTask('Commander au fournisseur');
    const size = effectiveShapeFontSize(task);

    expect(size).toBeLessThan(FONT_SIZE);
    expect('Commander'.length * size * CHAR_EM).toBeLessThanOrEqual(
      textWidth(task)
    );
  });

  test('keeps its size when every word already fits', () => {
    expect(effectiveShapeFontSize(buildTask('Vérifier le stock'))).toBe(
      FONT_SIZE
    );
  });
});
