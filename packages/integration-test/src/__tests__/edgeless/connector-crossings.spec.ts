/**
 * Connector line jumps end to end (ADR 0060).
 *
 * The unit suites pin the geometry, the stacking rules and the stored field
 * over fakes. What only a live editor answers is the user's path: a REAL
 * click in the connector toolbar's "Crossings" menu writes the one stored
 * key, Flat clears it, each pick is one undo step, a multi-selection is set
 * at once — and the SVG export, which replays the canvas renderer into
 * svgcanvas, draws the hop as an arc only on the connector that is ABOVE.
 */
import type { EdgelessRootBlockComponent } from '@labre/affine/blocks/root';
import { renderCanvasSvg } from '@labre/affine/blocks/surface';
import {
  type ConnectorElementModel,
  ConnectorMode,
  PointStyle,
} from '@labre/affine/model';
import { AFFINE_TOOLBAR_WIDGET } from '@labre/affine/widgets/toolbar';
import { page, userEvent } from '@vitest/browser/context';
import { beforeEach, describe, expect, test } from 'vitest';

import { wait } from '../utils/common.js';
import { getDocRootBlock } from '../utils/edgeless.js';
import { setupEditor } from '../utils/setup.js';

describe('connector crossings', () => {
  let edgeless!: EdgelessRootBlockComponent;

  beforeEach(async () => {
    sessionStorage.removeItem('blocksuite:prop:record');
    const cleanup = await setupEditor('edgeless');
    edgeless = getDocRootBlock(window.doc, window.editor, 'edgeless');
    edgeless.std.event.active = true;
    return cleanup;
  });

  /** A free-ended connector, straight by default, no heads: only the line is drawn. */
  const addLine = (
    from: [number, number],
    to: [number, number],
    mode: ConnectorMode = ConnectorMode.Straight
  ) => {
    const id = edgeless.service.crud.addElement('connector', {
      mode,
      source: { position: from },
      target: { position: to },
      frontEndpointStyle: PointStyle.None,
      rearEndpointStyle: PointStyle.None,
    });
    if (!id) throw new Error('failed to add a connector');
    return edgeless.service.crud.getElementById(id) as ConnectorElementModel;
  };

  /** A vertical line first (below), then a horizontal one across it (above). */
  const addCrossing = async () => {
    const below = addLine([300, 100], [300, 500]);
    const above = addLine([100, 300], [500, 300]);
    // On screen, so the contextual toolbar can be clicked.
    edgeless.gfx.viewport.setCenter(300, 300);
    await wait(200);
    return { below, above };
  };

  const toolbar = () =>
    (
      edgeless.widgetComponents[AFFINE_TOOLBAR_WIDGET] as
        | { toolbar?: HTMLElement }
        | undefined
    )?.toolbar ?? null;

  const settle = async () => {
    await wait(250);
    await edgeless.updateComplete;
    await wait(0);
  };

  const select = async (...ids: string[]) => {
    edgeless.gfx.selection.set({ elements: ids, editing: false });
    await settle();
  };

  const click = (element: Element | null | undefined) => {
    expect(element).toBeTruthy();
    return userEvent.click(page.elementLocator(element as HTMLElement));
  };

  /** Opens the "Crossings" menu and picks the entry named `label`. */
  const pick = async (label: 'Flat' | 'Bump' | 'Gap') => {
    const menu = toolbar()?.querySelector<HTMLElement>(
      'editor-menu-button[aria-label="crossings-menu"]'
    );
    expect(menu, 'the connector toolbar has no Crossings menu').toBeTruthy();
    await click(menu);
    await settle();
    await click(
      menu!.querySelector(`editor-icon-button[aria-label="${label}"]`)
    );
    await settle();
  };

  /** The `d` of every path the SVG export draws for one element. */
  const exportedPaths = (id: string) => {
    const svg = renderCanvasSvg(edgeless.std)?.svg ?? '';
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    return [...doc.querySelectorAll(`[data-labre-id="${id}"] path`)].map(
      path => path.getAttribute('d') ?? ''
    );
  };
  // svgcanvas writes `arc` as an elliptical arc command: matches "A 6 6 0 0 1",
  // rejects a path of "M"/"L" alone.
  const hasArc = (id: string) =>
    exportedPaths(id).some(d => /[Aa]\s*[\d.-]/.test(d));

  test('Bump writes the field, Flat clears it, one undo step each', async () => {
    const { above } = await addCrossing();
    window.doc.captureSync();
    await select(above.id);

    expect(above.yMap.has('crossing')).toBe(false);

    await pick('Bump');
    expect(above.crossing).toBe('bump');
    expect(above.yMap.get('crossing')).toBe('bump');

    await pick('Flat');
    expect(above.yMap.has('crossing')).toBe(false);

    window.doc.undo();
    await wait();
    expect(above.crossing).toBe('bump');
    window.doc.undo();
    await wait();
    expect(above.yMap.has('crossing')).toBe(false);
  });

  test('a multi-selection is set at once', async () => {
    const { below, above } = await addCrossing();
    await select(below.id, above.id);

    await pick('Gap');
    expect(below.crossing).toBe('gap');
    expect(above.crossing).toBe('gap');

    window.doc.undo();
    await wait();
    expect(below.yMap.has('crossing')).toBe(false);
    expect(above.yMap.has('crossing')).toBe(false);
  });

  test('the export hops on the connector above, never on the one below', async () => {
    const { below, above } = await addCrossing();
    expect(hasArc(above.id)).toBe(false);

    above.crossing = 'bump';
    below.crossing = 'bump';
    await wait();

    // Above: one bump, two quarter circles. Below: nothing to jump over.
    expect(hasArc(above.id)).toBe(true);
    expect(hasArc(below.id)).toBe(false);

    // Gap: the stroke stops across the crossing, no arc.
    above.crossing = 'gap';
    await wait();
    expect(hasArc(above.id)).toBe(false);
    // Two "M": the start, and the jump past the gap.
    expect(
      exportedPaths(above.id).some(d => (d.match(/M/g) ?? []).length >= 2)
    ).toBe(true);
  });

  /*
   * The PO's recette: every connector of a board set to Bump, and no bump,
   * because every crossing involved a curve. A free curve gets handles along
   * its longer axis, so each curve below is an S, symmetric about (300, 300),
   * crossing the straight line there once, far from every end.
   */
  test('a curve hops over a straight line, and a straight line over a curve', async () => {
    const below = addLine([300, 100], [300, 500]);
    const curveAbove = addLine([100, 200], [500, 400], ConnectorMode.Curve);
    curveAbove.crossing = 'bump';
    await wait();
    expect(hasArc(curveAbove.id)).toBe(true);

    below.crossing = 'bump';
    await wait();
    // The line below has nothing to jump over, whatever its own mode.
    expect(hasArc(below.id)).toBe(false);

    const curveBelow = addLine([200, 600], [400, 1000], ConnectorMode.Curve);
    const lineAbove = addLine([100, 800], [500, 800]);
    lineAbove.crossing = 'bump';
    await wait();
    expect(hasArc(lineAbove.id)).toBe(true);
    expect(hasArc(curveBelow.id)).toBe(false);
  });

  test('the next connector is flat: a crossing is not a remembered style', async () => {
    const { above } = await addCrossing();
    await select(above.id);
    await pick('Bump');
    expect(above.crossing).toBe('bump');

    const next = addLine([100, 600], [500, 600]);
    expect(next.yMap.has('crossing')).toBe(false);
  });
});
