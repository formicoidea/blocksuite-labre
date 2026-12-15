import { FrameworkBackgroundElementModel } from '@labre/affine-model';
import { GfxPrimitiveElementModel } from '@labre/std/gfx';
import { describe, expect, test } from 'vitest';

import {
  createSvgContext,
  runWithRecordingPath2D,
} from '../extensions/export-svg/svg-context.js';
import {
  exportBoundOf,
  selectBoardElements,
} from '../extensions/export-svg/render.js';
import { taggedPath2D } from '../extensions/export-svg/tagged-path.js';

/* ── Stubs ────────────────────────────────────────────────────────────── */

/**
 * Prototype-grafted stubs rather than real element models: the two pure
 * functions under test read nothing but `xywh` and the model's class, so
 * nothing here needs a surface, a store or a canvas. Same arrangement as
 * `gfx/wardley/src/__tests__/owm-board-stub.ts`.
 */
function fakeBackground(xywh: string): FrameworkBackgroundElementModel {
  const model = Object.create(FrameworkBackgroundElementModel.prototype);
  Object.defineProperty(model, 'xywh', { value: xywh });
  return model as FrameworkBackgroundElementModel;
}

function fakeElement(xywh: string): GfxPrimitiveElementModel {
  const model = Object.create(GfxPrimitiveElementModel.prototype);
  Object.defineProperty(model, 'xywh', { value: xywh });
  return model as GfxPrimitiveElementModel;
}

/* ── The SVG context ──────────────────────────────────────────────────── */

describe('createSvgContext', () => {
  test('records shapes and text as SVG nodes', () => {
    const { ctx, serialize } = createSvgContext(200, 100);

    ctx.fillStyle = '#ff0000';
    ctx.fillRect(10, 20, 30, 40);
    ctx.font = '16px sans-serif';
    ctx.fillText('Wardley', 5, 90);

    const svg = serialize();

    expect(svg).toMatch(/<(rect|path)\b/);
    expect(svg).toContain('<text');
    expect(svg).toContain('Wardley');
  });

  test('text leaves with the public font name and no dangling decoration', () => {
    const { ctx, serialize } = createSvgContext(200, 100);

    ctx.font = '24px "blocksuite:surface:Inter", sans-serif';
    ctx.fillText('Alpha', 5, 30);

    const svg = serialize();

    expect(svg).toContain('font-family="&quot;Inter&quot;, sans-serif"');
    expect(svg).not.toContain('blocksuite:surface:');
    expect(svg).not.toContain('text-decoration="undefined"');
  });

  test('the root svg carries a viewBox, px sizes and the namespace', () => {
    const svg = createSvgContext(640, 480).serialize();

    expect(svg).toContain('viewBox="0 0 640 480"');
    expect(svg).toContain('width="640px"');
    expect(svg).toContain('height="480px"');
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
  });

  test('getLineDash reads back what setLineDash set, as Canvas2D does', () => {
    // svgcanvas 2.6.0 has no getLineDash; a renderer calling it aborted the
    // whole export (the UML lifeline did).
    const { ctx } = createSvgContext(10, 10);

    expect(ctx.getLineDash()).toEqual([]);
    ctx.setLineDash([4, 2.5]);
    expect(ctx.getLineDash()).toEqual([4, 2.5]);
    ctx.save();
    ctx.setLineDash([]);
    expect(ctx.getLineDash()).toEqual([]);
    ctx.restore();
    expect(ctx.getLineDash()).toEqual([4, 2.5]);
  });

  test('a dashed stroke is written out as stroke-dasharray', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.strokeStyle = '#000000';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 40);
    ctx.stroke();

    expect(serialize()).toMatch(/<path[^>]*stroke-dasharray="6,4"/);
  });

  test('a solid stroke carries no stroke-dasharray, a dashed one keeps it (#881)', () => {
    // svgcanvas 2.6.0 starts `lineDash` as `[]` where its "SVG default" is
    // `null`, so every stroke drawn before the first `setLineDash` was
    // written with `stroke-dasharray=""`, an invalid value some importers
    // choke on.
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.strokeStyle = '#000000';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 40);
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(10, 40);
    ctx.stroke();
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(20, 40);
    ctx.stroke();

    const paths = serialize().match(/<path\b[^>]*>/g) ?? [];
    expect(paths).toHaveLength(3);
    expect(paths[0]).not.toContain('stroke-dasharray');
    expect(paths[1]).toContain('stroke-dasharray="6,4"');
    expect(paths[2]).not.toContain('stroke-dasharray');
  });

  test('the canvas handed to RoughCanvas resolves back to the context', () => {
    const { ctx, canvas } = createSvgContext(10, 10);

    expect(canvas.getContext('2d')).toBe(ctx);
  });
});

/* ── Static SVG 1.1 paint ─────────────────────────────────────────────── */

/**
 * svgcanvas writes a fill or stroke verbatim unless it reads `rgba`, so an
 * 8-digit hex or the keyword `transparent` reached the file as-is. Neither is
 * an SVG 1.1 paint: PowerPoint's importer drops them and paints the shape in
 * its own theme colour, which is how a Wardley map's area zones and pipeline
 * whites changed colour once inserted in a slide. The paint must leave as
 * `rgb()` plus an `-opacity` attribute, or as `none`.
 */
describe('createSvgContext — static paint', () => {
  // The Wardley `AREA_FILL` and `PIPELINE_FILL`, spelled out here because the
  // surface package sits below the framework packages.
  const AREA_FILL = '#c6dbfc40';
  const PIPELINE_FILL = '#ffffff99';

  const EIGHT_DIGIT_HEX_PAINT =
    /(fill|stroke|stop-color)="#[0-9a-f]{8}"|(fill|stroke|stop-color)="#[0-9a-f]{4}"/i;

  function attr(svg: string, tag: string, name: string): string | undefined {
    const node = svg.match(new RegExp(`<${tag}\\b[^>]*>`))?.[0];
    return node?.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  }

  test('an 8-digit hex fill leaves as rgb() plus fill-opacity', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.fillStyle = AREA_FILL;
    ctx.fillRect(0, 0, 10, 10);

    const svg = serialize();

    expect(svg).not.toMatch(EIGHT_DIGIT_HEX_PAINT);
    expect(attr(svg, 'rect', 'fill')).toBe('rgb(198,219,252)');
    expect(Number(attr(svg, 'rect', 'fill-opacity'))).toBeCloseTo(
      0x40 / 255,
      5
    );
  });

  test('an 8-digit hex stroke leaves as rgb() plus stroke-opacity', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.strokeStyle = PIPELINE_FILL;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(10, 0);
    ctx.stroke();

    const svg = serialize();

    expect(svg).not.toMatch(EIGHT_DIGIT_HEX_PAINT);
    expect(attr(svg, 'path', 'stroke')).toBe('rgb(255,255,255)');
    expect(Number(attr(svg, 'path', 'stroke-opacity'))).toBeCloseTo(
      0x99 / 255,
      5
    );
  });

  test('`transparent` and a zero alpha leave as `none`', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.fillStyle = 'transparent';
    ctx.strokeStyle = '#00000000';
    ctx.beginPath();
    ctx.rect(0, 0, 10, 10);
    ctx.fill();
    ctx.stroke();

    const svg = serialize();

    expect(svg).not.toContain('transparent');
    expect(svg).not.toMatch(EIGHT_DIGIT_HEX_PAINT);
    expect(attr(svg, 'path', 'fill')).toBe('none');
    expect(attr(svg, 'path', 'stroke')).toBe('none');
  });

  test('the alpha composes with globalAlpha, as on the canvas', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.globalAlpha = 0.5;
    ctx.fillStyle = AREA_FILL;
    ctx.fillRect(0, 0, 10, 10);

    expect(Number(attr(serialize(), 'rect', 'fill-opacity'))).toBeCloseTo(
      (0x40 / 255) * 0.5,
      5
    );
  });

  test('a gradient stop with an 8-digit hex leaves as stop-color plus stop-opacity', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    const gradient = ctx.createLinearGradient(0, 0, 50, 0);
    gradient.addColorStop(0, AREA_FILL);
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 50, 50);

    const svg = serialize();
    const stops = [...svg.matchAll(/<stop\b[^>]*>/g)].map(match => match[0]);

    expect(svg).not.toContain('transparent');
    expect(svg).not.toMatch(EIGHT_DIGIT_HEX_PAINT);
    expect(stops[0]).toContain('stop-color="rgb(198,219,252)"');
    expect(stops[1]).toContain('stop-color="rgb(0,0,0)"');
    expect(stops[1]).toContain('stop-opacity="0"');
    expect(attr(svg, 'rect', 'fill')).toMatch(/^url\(#/);
  });

  test('an opaque colour is written exactly as the renderer gave it', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.fillStyle = '#1f2328';
    ctx.fillText('Label', 0, 10);

    const svg = serialize();

    expect(attr(svg, 'text', 'fill')).toBe('#1f2328');
    expect(svg).not.toMatch(/fill-opacity/);
  });

  test('a style restored by restore() is still static paint', () => {
    const { ctx, serialize } = createSvgContext(50, 50);

    ctx.fillStyle = AREA_FILL;
    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.restore();
    ctx.fillRect(0, 0, 10, 10);

    const svg = serialize();

    expect(svg).not.toMatch(EIGHT_DIGIT_HEX_PAINT);
    expect(attr(svg, 'rect', 'fill')).toBe('rgb(198,219,252)');
  });
});

/* ── The Path2D shim ──────────────────────────────────────────────────── */

describe('runWithRecordingPath2D', () => {
  test('a Path2D built from a `d` string is painted verbatim', () => {
    const svg = runWithRecordingPath2D(() => {
      const { ctx, serialize } = createSvgContext(50, 50);
      ctx.fillStyle = '#00ff00';
      ctx.fill(new Path2D('M0 0 L10 0 L10 10 Z'));
      return serialize();
    });

    expect(svg).toMatch(/<path[^>]*\bd="M0 0 L10 0 L10 10 Z"/);
  });

  test('a recorded path is a real Path2D, usable on a real canvas', () => {
    // A renderer may memoise the paths it builds, so an instance made while the
    // shim is up can outlive the export and reach a real canvas context later.
    const NativePath2D = globalThis.Path2D;

    runWithRecordingPath2D(() => {
      const path = new Path2D('M0 0 L10 0');
      expect(path).toBeInstanceOf(NativePath2D);
      const real = document
        .createElement('canvas')
        .getContext('2d') as CanvasRenderingContext2D;
      expect(() => real.stroke(path)).not.toThrow();
    });
  });

  test('clip(path, "evenodd") yields a clipPath carrying the rule', () => {
    const svg = runWithRecordingPath2D(() => {
      const { ctx, serialize } = createSvgContext(50, 50);
      const path = new Path2D();
      path.rect(0, 0, 50, 50);
      path.rect(10, 10, 10, 10);
      ctx.clip(path, 'evenodd');
      ctx.fillStyle = '#0000ff';
      ctx.fillRect(0, 0, 50, 50);
      return serialize();
    });

    expect(svg).toContain('<clipPath');
    const clipPath = svg.slice(
      svg.indexOf('<clipPath'),
      svg.indexOf('</defs>')
    );
    expect(clipPath).toContain('clip-rule="evenodd"');
    expect(clipPath).toMatch(/\bd="M 0 0 L 50 0[^"]*M 10 10\b/);
  });

  test('fill(path, "evenodd") yields fill-rule on the path', () => {
    const svg = runWithRecordingPath2D(() => {
      const { ctx, serialize } = createSvgContext(50, 50);
      const path = new Path2D();
      path.rect(0, 0, 50, 50);
      ctx.fill(path, 'evenodd');
      return serialize();
    });

    expect(svg).toMatch(/<path[^>]*fill-rule="evenodd"/);
  });

  test('an injected path carries the current matrix as a transform', () => {
    // svgcanvas bakes the matrix into the coordinates it emits itself; an
    // injected `d` did not go through that, so the matrix must ride along.
    const svg = runWithRecordingPath2D(() => {
      const { ctx, serialize } = createSvgContext(50, 50);
      ctx.translate(10, 20);
      ctx.fillStyle = '#000000';
      ctx.fill(new Path2D('M0 0 L1 0'));
      return serialize();
    });

    expect(svg).toMatch(/<path[^>]*transform="matrix\(1 0 0 1 10 20\)"/);
  });

  test('a stroked injected path keeps its unscaled stroke width', () => {
    // svgcanvas pre-multiplies `lineWidth` by the matrix scale; with the matrix
    // now on the node, that would scale the stroke twice.
    const svg = runWithRecordingPath2D(() => {
      const { ctx, serialize } = createSvgContext(50, 50);
      ctx.scale(2, 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#000000';
      ctx.stroke(new Path2D('M0 0 L10 0'));
      return serialize();
    });

    expect(svg).toMatch(/<path[^>]*stroke-width="3"/);
  });

  test('an untagged Path2D is dropped, not painted stale', () => {
    // A native Path2D is a black box; nothing can read its geometry back.
    const opaque = new Path2D('M0 0 L10 10');

    const svg = runWithRecordingPath2D(() => {
      const { ctx, serialize } = createSvgContext(50, 50);
      ctx.fillStyle = '#000000';
      ctx.fill(new Path2D('M0 0 L1 0'));
      ctx.fill(opaque);
      return serialize();
    });

    expect(svg).toContain('d="M0 0 L1 0"');
    expect(svg).not.toContain('M0 0 L10 10');
  });

  test('a path unsupported by the recorder fails loudly', () => {
    expect(() =>
      runWithRecordingPath2D(() => new Path2D().arc(0, 0, 1, 0, 1))
    ).toThrow(/not recorded/);
  });

  test('the global Path2D is restored, including when the render throws', () => {
    const original = globalThis.Path2D;

    runWithRecordingPath2D(() => {
      expect(globalThis.Path2D).not.toBe(original);
    });
    expect(globalThis.Path2D).toBe(original);

    expect(() =>
      runWithRecordingPath2D(() => {
        throw new Error('boom');
      })
    ).toThrow('boom');
    expect(globalThis.Path2D).toBe(original);
  });
});

describe('taggedPath2D', () => {
  test('a tagged native Path2D is painted, shim or no shim', () => {
    // The case that matters: a renderer memoises its curves on an ordinary
    // canvas paint, long before any export, and hands that memo over later.
    const memoised = taggedPath2D('M0 0 L10 10 L20 0');

    for (const paint of [
      (fn: () => string) => fn(),
      (fn: () => string) => runWithRecordingPath2D(fn),
    ]) {
      const svg = paint(() => {
        const { ctx, serialize } = createSvgContext(50, 50);
        ctx.strokeStyle = '#000000';
        ctx.stroke(memoised);
        return serialize();
      });

      expect(svg).toContain('d="M0 0 L10 10 L20 0"');
    }
  });

  test('is a real Path2D a real canvas still accepts', () => {
    const real = document
      .createElement('canvas')
      .getContext('2d') as CanvasRenderingContext2D;

    const path = taggedPath2D('M0 0 L10 0');

    expect(path).toBeInstanceOf(Path2D);
    expect(() => real.stroke(path)).not.toThrow();
  });
});

/* ── What goes into a board's picture ─────────────────────────────────── */

describe('selectBoardElements', () => {
  test('keeps the board and drops a neighbouring background', () => {
    const board = fakeBackground('[0,0,100,100]');
    const neighbour = fakeBackground('[90,0,100,100]');
    const node = fakeElement('[10,10,20,20]');

    const kept = selectBoardElements(board, [board, node, neighbour]);

    expect(kept).toContain(board);
    expect(kept).toContain(node);
    expect(kept).not.toContain(neighbour);
  });

  test('keeps a background nested entirely inside the board', () => {
    // A UML partition in its diagram frame, a C4 boundary in its board: the
    // nested frame is part of the picture, like the elements it holds.
    const board = fakeBackground('[0,0,100,100]');
    const nested = fakeBackground('[10,10,50,50]');
    const flush = fakeBackground('[0,0,100,40]');
    const node = fakeElement('[20,20,10,10]');

    expect(selectBoardElements(board, [board, nested, flush, node])).toEqual([
      board,
      nested,
      flush,
      node,
    ]);
  });

  test('drops a background that overlaps the board without fitting inside', () => {
    const board = fakeBackground('[0,0,100,100]');
    const overlapping = fakeBackground('[50,50,100,20]');
    const nested = fakeBackground('[10,10,20,20]');

    const kept = selectBoardElements(board, [board, nested, overlapping]);

    expect(kept).toEqual([board, nested]);
  });

  test('drops a background that encloses the board', () => {
    // Exporting a partition must not paint the diagram frame around it.
    const board = fakeBackground('[10,10,20,20]');
    const parent = fakeBackground('[0,0,100,100]');

    expect(selectBoardElements(board, [parent, board])).toEqual([board]);
  });

  test('preserves the query order, which is the canvas z-order', () => {
    const board = fakeBackground('[0,0,100,100]');
    const first = fakeElement('[0,0,10,10]');
    const second = fakeElement('[0,0,10,10]');

    expect(selectBoardElements(board, [board, first, second])).toEqual([
      board,
      first,
      second,
    ]);
  });

  test('puts the board under everything when the query missed it', () => {
    const board = fakeBackground('[0,0,100,100]');
    const node = fakeElement('[10,10,20,20]');

    expect(selectBoardElements(board, [node])).toEqual([board, node]);
  });
});

describe('exportBoundOf', () => {
  test('is the board frame when nothing overhangs it', () => {
    const board = fakeBackground('[0,0,100,100]');
    const node = fakeElement('[10,10,20,20]');

    const bound = exportBoundOf(board, [board, node]);

    expect([bound.x, bound.y, bound.w, bound.h]).toEqual([0, 0, 100, 100]);
  });

  test('widens to hold a label overhanging the frame', () => {
    const board = fakeBackground('[0,0,100,100]');
    const label = fakeElement('[90,-10,40,20]');

    const bound = exportBoundOf(board, [board, label]);

    expect([bound.x, bound.y, bound.w, bound.h]).toEqual([0, -10, 130, 110]);
  });
});
