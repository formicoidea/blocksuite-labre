/**
 * A centre label written without its box gets one on the authoring peer.
 *
 * `hasLabel()` paints a centre label only when `labelXYWH` is set. The `.bpmn`
 * importer and five framework toolboxes wrote `text` alone, so a BPMN flow
 * named « Oui » was stored and never painted (connector bench GF3, 08/12).
 * `updatePath` now seeds the box the label editor would have measured, and the
 * renderers paint a derived box until one is stored.
 *
 * What it would have caught:
 * - a connector routed by a local gesture with `text` and no box (no label);
 * - a seed written when opening a document or watching a remote peer, or on a
 *   readonly store (nothing is written on load);
 * - a text stored without a box and painted nowhere (a headless writer's flow
 *   opened in the editor);
 * - a box sized by guess instead of by the measured text.
 *
 * @vitest-environment happy-dom
 */
import {
  ConnectorElementModel,
  ConnectorMode,
  PointStyle,
} from '@labre/affine-model';
import { beforeAll, describe, expect, test } from 'vitest';
import * as Y from 'yjs';

import { ConnectorPathGenerator } from '../connector-manager.js';
import {
  LABEL_HORIZONTAL_PADDING,
  paintedCentreLabelXYWH,
} from '../text/label-box.js';

/** The stubbed canvas measures every character 10px wide. */
const CHAR_WIDTH = 10;
/** The straight path runs from x = 0 to x = PATH_LENGTH. */
const PATH_LENGTH = 200;

beforeAll(() => {
  const measureCtx = {
    font: '',
    measureText: (text: string) => ({
      width: text.length * CHAR_WIDTH,
      fontBoundingBoxAscent: 12,
      fontBoundingBoxDescent: 4,
    }),
  };
  HTMLCanvasElement.prototype.getContext = (() =>
    measureCtx) as unknown as HTMLCanvasElement['getContext'];
});

function buildConnector(text: string | undefined, readonly = false) {
  const doc = new Y.Doc();
  const yMap = new Y.Map<unknown>();
  doc.getMap<Y.Map<unknown>>('elements').set('connector-1', yMap);
  const surface = {
    _decoratorState: { creating: false, deriving: false, skipField: false },
    store: { readonly, transact: (fn: () => void) => doc.transact(fn) },
  };
  const model = new ConnectorElementModel({
    id: 'connector-1',
    yMap,
    model: surface as never,
    stashedStore: new Map(),
    onChange: () => {},
  });
  model.mode = ConnectorMode.Straight;
  model.source = { position: [0, 0] };
  model.target = { position: [PATH_LENGTH, 0] };
  model.frontEndpointStyle = PointStyle.None;
  model.rearEndpointStyle = PointStyle.None;
  if (text !== undefined) model.text = new Y.Text(text);
  return model;
}

describe('a centre label stored without its box', () => {
  test('is given one, centred on the path, by a local gesture', () => {
    const connector = buildConnector('Oui');
    ConnectorPathGenerator.updatePath(connector, null);

    const box = connector.labelXYWH;
    expect(box).toBeDefined();
    const [x, , w] = box!;
    expect(w).toBe('Oui'.length * CHAR_WIDTH + LABEL_HORIZONTAL_PADDING * 2);
    expect(x + w / 2).toBeCloseTo(PATH_LENGTH / 2);
    expect(connector.hasLabel()).toBe(true);
  });

  test('is painted, not written, when the document is merely opened', () => {
    // A headless writer (the workspace connector) routes no path, so the
    // first editor to see the flow is one OPENING the document.
    const connector = buildConnector('Oui');
    ConnectorPathGenerator.updatePath(connector, null, undefined, {
      persistLabelXYWH: false,
    });
    expect(connector.labelXYWH).toBeUndefined();

    const painted = paintedCentreLabelXYWH(connector);
    expect(painted).not.toBeNull();
    const [x, , w] = painted!;
    expect(x + w / 2).toBeCloseTo(PATH_LENGTH / 2);
  });

  test('is left alone on a readonly store', () => {
    const connector = buildConnector('Oui', true);
    ConnectorPathGenerator.updatePath(connector, null);
    expect(connector.labelXYWH).toBeUndefined();
  });

  test('is not seeded while the label is hidden', () => {
    const connector = buildConnector('Oui');
    connector.labelDisplay = false;
    ConnectorPathGenerator.updatePath(connector, null);
    expect(connector.labelXYWH).toBeUndefined();
    expect(paintedCentreLabelXYWH(connector)).toBeNull();
  });

  test('is not created for an empty or absent text', () => {
    const blank = buildConnector('  ');
    const none = buildConnector(undefined);
    ConnectorPathGenerator.updatePath(blank, null);
    ConnectorPathGenerator.updatePath(none, null);
    expect(blank.labelXYWH).toBeUndefined();
    expect(none.labelXYWH).toBeUndefined();
  });
});
