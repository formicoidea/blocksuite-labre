import {
  parseSvgSketch,
  sanitizeSvg,
} from '@labre/affine-block-surface/interchange';
import { describe, expect, it, vi } from 'vitest';

import { NODE_SIZE } from '../consts.js';
import { BPMN_SVG_IMPORT } from '../interchange-headless.js';
import { BPMN_ROLE } from '../roles.js';
import { importBpmnSvg } from '../svg-import.js';

// The real functions, counted: each one reads the file once when called.
vi.mock('@labre/affine-block-surface/interchange', async original => {
  const real =
    await original<typeof import('@labre/affine-block-surface/interchange')>();
  return {
    ...real,
    parseSvgSketch: vi.fn(real.parseSvgSketch),
    sanitizeSvg: vi.fn(real.sanitizeSvg),
  };
});

/**
 * A BPMN sketch SVG is read as the process it is a picture of (ADR 0032,
 * amendment of 2026-12-04).
 *
 * Why this spec exists: the reader used to hand a BPMN picture back as plain
 * shapes, strokes and free texts, and the host promoted them itself
 * (`apps/connector/src/core/bpmn-sketch.ts` in the Labre app, recette
 * 2026-12-04 B2/A1). The promotion now lives here, beside the `.bpmn`
 * reader it hands the process to: rounded rects become tasks, circles events,
 * diamonds exclusive gateways, sharp bands lanes, at the pack's sizes, in a
 * pool named after the `<title>` — and the visual tier's promises hold (no
 * payload, nothing carried), and a picture with no node is today's sketch.
 */

const SKETCH = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="400" viewBox="0 0 900 400">
  <title>Order handling</title>
  <rect x="0" y="0" width="900" height="400" fill="none" stroke="#000"/>
  <rect x="0" y="0" width="30" height="400" fill="none" stroke="#000"/>
  <rect x="30" y="0" width="870" height="200" fill="none" stroke="#000"/>
  <rect x="30" y="200" width="870" height="200" fill="none" stroke="#000"/>
  <text x="45" y="100" font-size="14" transform="rotate(-90 45 100)" text-anchor="middle">Sales</text>
  <text x="45" y="300" font-size="14" transform="rotate(-90 45 300)" text-anchor="middle">Warehouse</text>
  <circle cx="110" cy="100" r="15" fill="#fff" stroke="#000"/>
  <text x="110" y="140" font-size="12" text-anchor="middle">Order received</text>
  <line x1="125" y1="100" x2="200" y2="100" stroke="#000"/>
  <polygon points="192,95 200,100 192,105" fill="#000"/>
  <rect x="200" y="70" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>
  <text x="260" y="105" font-size="12" text-anchor="middle">Check order</text>
  <line x1="320" y1="100" x2="380" y2="100" stroke="#000"/>
  <polygon points="405,75 430,100 405,125 380,100" fill="#fff" stroke="#000"/>
  <text x="405" y="145" font-size="12" text-anchor="middle">In stock?</text>
  <path d="M 405 125 L 405 300 L 480 300" fill="none" stroke="#000"/>
  <rect x="480" y="270" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>
  <text x="540" y="305" font-size="12" text-anchor="middle">Ship goods</text>
  <line x1="600" y1="300" x2="700" y2="300" stroke="#000"/>
  <circle cx="715" cy="300" r="15" fill="#fff" stroke="#000" stroke-width="3"/>
  <text x="715" y="340" font-size="12" text-anchor="middle">Shipped</text>
  <text x="700" y="40" font-size="12">Remark: call the customer</text>
</svg>`;

const ofType = (result: ReturnType<typeof importBpmnSvg>, type: string) =>
  result.elements.filter(props => props.type === type);
const sizeOf = (xywh: unknown) => {
  const [, , w, h] = JSON.parse(String(xywh)) as number[];
  return { w, h };
};

describe('a BPMN sketch is read as a process', () => {
  const result = importBpmnSvg(SKETCH);

  it('reads tasks, events and a gateway, at the pack’s sizes', () => {
    const nodes = ofType(result, 'bpmnNode');
    const kinds = nodes.map(node => node.kind).sort();
    expect(kinds).toEqual([
      'endEvent',
      'gatewayExclusive',
      'startEvent',
      'task',
      'task',
    ]);
    for (const node of nodes) {
      const kind = node.kind as keyof typeof NODE_SIZE;
      expect(sizeOf(node.xywh), String(kind)).toEqual(NODE_SIZE[kind]);
    }
  });

  it('names the nodes after the texts in and under them', () => {
    const words = JSON.stringify(result.elements);
    for (const name of [
      'Check order',
      'Ship goods',
      'Order received',
      'In stock?',
      'Shipped',
    ]) {
      expect(words, name).toContain(name);
    }
    const free = result.elements.filter(
      props => props.type === 'text' && props.role === undefined
    );
    expect(free.map(props => props.text)).toEqual([
      'Remark: call the customer',
    ]);
  });

  it('wires the sequence flows between the nodes they join', () => {
    const flows = ofType(result, 'connector');
    expect(flows).toHaveLength(4);
    const ids = new Set(result.elements.map(props => props.id));
    for (const flow of flows) {
      expect(ids.has((flow.source as { id: string }).id)).toBe(true);
      expect(ids.has((flow.target as { id: string }).id)).toBe(true);
    }
  });

  it('draws one pool named after the title, with the two lanes in order', () => {
    const [pool, ...others] = ofType(result, 'bpmnPool');
    expect(others).toEqual([]);
    expect(pool.role).toBe(BPMN_ROLE.pool);
    expect(pool.name).toBe('Order handling');
    expect((pool.lanes as { name?: string }[]).map(lane => lane.name)).toEqual([
      'Sales',
      'Warehouse',
    ]);
  });

  it('keeps the visual tier’s promises', () => {
    expect(JSON.stringify(result.elements)).not.toContain('"interchange"');
    expect(result.report.carried).toBe(0);
    expect(result.report.quarantined).toBe(0);
    expect(result.report.sourceVersion).toBe('SVG (recognised by shape)');
    const remainder = result.report.notes.find(
      note =>
        note.messageKey ===
        'com.labre.bpmn.import.svg.remark.sketched-remainder'
    );
    expect(remainder?.messageParams?.count).toBe(1);
  });

  it('says so when there is no title to name the pool after', () => {
    const untitled = importBpmnSvg(
      SKETCH.replace('<title>Order handling</title>', '')
    );
    const [pool] = ofType(untitled, 'bpmnPool');
    expect(pool.name).toBe('');
    expect(
      untitled.report.notes.some(
        note => note.messageKey === 'com.labre.bpmn.import.svg.remark.untitled'
      )
    ).toBe(true);
  });

  it('names an untitled pool after the file the caller read it from', () => {
    const named = importBpmnSvg(
      SKETCH.replace('<title>Order handling</title>', ''),
      { name: 'orders.svg' }
    );
    const [pool] = ofType(named, 'bpmnPool');
    expect(pool.name).toBe('orders.svg');
    expect(
      named.report.notes.some(
        note => note.messageKey === 'com.labre.bpmn.import.svg.remark.untitled'
      )
    ).toBe(false);
  });

  it('reads only what is drawn: no event out of a marker, no hidden name', () => {
    // bpmn.io's message-flow start marker is a circle inside `<defs>`; a
    // measuring text is `display:none`. Neither draws where it is written.
    const withScaffolding = SKETCH.replace(
      '</svg>',
      `<defs><marker id="m"><circle cx="5" cy="5" r="4"/></marker></defs>
       <text x="700" y="300" display="none">Measure me</text></svg>`
    );
    const read = importBpmnSvg(withScaffolding);
    const plain = importBpmnSvg(SKETCH);
    const kinds = (result: ReturnType<typeof importBpmnSvg>) =>
      result.elements
        .map(
          props =>
            `${String(props.type)}:${String(props.kind ?? props.shapeType ?? '')}`
        )
        .sort();
    expect(kinds(read)).toEqual(kinds(plain));
    // The hidden text sits under the end event: read, it would rename it.
    expect(JSON.stringify(read.elements)).not.toContain('Measure me');
  });

  it('draws a pool around a sketch that drew none', () => {
    const bare = importBpmnSvg(
      `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><title>Bare</title>
        <circle cx="40" cy="100" r="15" fill="#fff" stroke="#000"/>
        <line x1="55" y1="100" x2="150" y2="100" stroke="#000"/>
        <rect x="150" y="70" width="120" height="60" rx="8" fill="#fff" stroke="#000"/>
      </svg>`
    );
    const [pool] = ofType(bare, 'bpmnPool');
    expect(pool.name).toBe('Bare');
    expect(pool.lanes ?? []).toEqual([]);
    expect(ofType(bare, 'bpmnNode').map(node => node.kind)).toEqual([
      'startEvent',
      'task',
    ]);
  });

  it('is the shared sketch, byte for byte, when no node is drawn', () => {
    const plain = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100">
      <rect x="10" y="10" width="80" height="40"/><text x="20" y="80">Hi</text></svg>`;
    expect(importBpmnSvg(plain)).toEqual(parseSvgSketch(plain));
  });

  // #933: past the cap the file was parsed and sanitised for the recogniser,
  // then again for the sketch. The script holds the notes to one copy too.
  it('reads a file past its cap once, with the sketch’s own notes', () => {
    const past = `<svg xmlns="http://www.w3.org/2000/svg"><script>x</script>${'<circle cx="9" cy="9" r="9"/>'.repeat(501)}</svg>`;
    vi.mocked(sanitizeSvg).mockClear();
    vi.mocked(parseSvgSketch).mockClear();
    const result = importBpmnSvg(past);
    const reads =
      vi.mocked(sanitizeSvg).mock.calls.length +
      vi.mocked(parseSvgSketch).mock.calls.length;
    expect(reads).toBe(1);
    expect(result).toEqual(parseSvgSketch(past));
    expect(result.report.notes).toHaveLength(1);
  });

  it('reads a hostile file as data: nothing runs, no id is the file’s', () => {
    const hostile = importBpmnSvg(
      `<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><title>&lt;script&gt;x</title>
        <script>alert(2)</script>
        <rect id="__proto__" x="10" y="10" width="120" height="60" rx="8" onclick="alert(3)"/>
        <text x="70" y="45">"&gt;&lt;img src=x&gt;</text>
      </svg>`
    );
    const json = JSON.stringify(hostile.elements);
    expect(json).not.toContain('__proto__');
    expect(json).not.toContain('alert');
    const [task] = ofType(hostile, 'bpmnNode');
    expect(task.kind).toBe('task');
  });

  it('is what the `bpmn:svg:import` capability runs', () => {
    expect(BPMN_SVG_IMPORT.run).toBe(importBpmnSvg);
  });
});
