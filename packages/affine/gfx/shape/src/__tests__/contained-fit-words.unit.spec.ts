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
 * - a shrink applied to a text whose words already fit;
 * - words split otherwise than the wrapper splits them (a hyphen breaks);
 * - a run that fits no line even at the floor shrunk to the floor for nothing.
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

  test('breaks a hyphenated word at its hyphen, as the wrapper does', () => {
    // « Order-to-fulfil » is one run of 16 characters but the wrapper's
    // tokens are « Order- », « to- », « fulfil »: they fit at 18px.
    expect(effectiveShapeFontSize(buildTask('Order-to-fulfil'))).toBe(
      FONT_SIZE
    );
  });

  test('does not shrink a run that fits no line even at the floor', () => {
    // A URL or a CJK run: shrinking to the floor would not keep it whole, so
    // it breaks as before, at the configured size.
    expect(
      effectiveShapeFontSize(buildTask('https://example.com/a/very/long/path'))
    ).toBe(FONT_SIZE);
  });

  test('keeps its size when every word already fits', () => {
    expect(effectiveShapeFontSize(buildTask('Vérifier le stock'))).toBe(
      FONT_SIZE
    );
  });
});
