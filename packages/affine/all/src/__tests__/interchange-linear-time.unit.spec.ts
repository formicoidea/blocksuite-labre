import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  InterchangeImportError,
  isSafeSvgValue,
  parseSvgSketch,
  readXml,
  sanitizeSvgNode,
  serializeXmlNode,
  XML_MAX_CHARACTERS,
  XML_MAX_NODES,
  XML_READ_TOO_LARGE,
  XmlElement,
  type XmlNode,
} from '@labre/affine-block-surface/interchange';
import {
  BPMN_SVG_IMPORT,
  BPMN_XML_IMPORT,
} from '@labre/affine-gfx-bpmn/interchange';
import {
  drawioCompartments,
  stereotypesOf,
  UML_XMI_ERRORS,
  umlElementsWithForeign,
  XMI_MAX_DEPTH,
} from '@labre/affine-gfx-uml';
import {
  decodeDrawio,
  UML_DRAWIO_DECODE_ERRORS,
  UML_DRAWIO_IMPORT,
  UML_PLANTUML_IMPORT,
  UML_XMI_IMPORT,
} from '@labre/affine-gfx-uml/interchange';
import { WARDLEY_SVG_IMPORT } from '@labre/affine-gfx-wardley/interchange';
import { describe, expect, it, vi } from 'vitest';

import { ROOT } from './translations/source-files.js';

/**
 * GUARD — the denials of service two security reviews found in the
 * `./interchange` readers stay fixed (ADR 0012, P3 amendment "bounded").
 *
 * A server runs these readers on a stranger's file: the labre import function
 * has 256 MiB and two seconds of CPU. The review of 394219550 found no
 * execution flaw and nine faults, the counter-review of 49aa247ce eight more in
 * the UML readers; each case below is one of them, with what it cost BEFORE the
 * fix (Node 22) in its comment. **What it would catch**: that fault coming
 * back — a copy per entry where a push did, a search of the stack or of the
 * rest of the line per token, a cap checked after the tree is built, a table
 * read by a name the file chose that has a prototype, a spread over the file's
 * values, a recursion the file can make deep.
 *
 * What it does NOT prove: that every reader is linear on every input. It holds
 * the cases found, no more. The XMI reader's recursions are bounded by a depth
 * cap ({@link XMI_MAX_DEPTH}), not removed; a 200 000-node SVG still reads in
 * about two seconds and 340 MiB of heap on an idle machine; the node and
 * character caps are what bound the rest.
 *
 * The time budget is the import function's own 1.5 s
 * (`import-linear-time.test.ts`), and like the server's limit it is CPU time,
 * not the clock: on a loaded machine the same read waited a minute for 0.7 s of
 * work, and the guard failed on the queue (#923). The inputs are sized so that
 * the quadratic version took several times that. Where a timing would not
 * separate before from after, the case counts what the reader did instead.
 */

const BUDGET_MS = 1_500;

// Vitest's own limit is a clock, so it would fail on the queue too. It guards
// nothing here, a synchronous read cannot be interrupted anyway.
vi.setConfig({ testTimeout: 120_000 });

const BPMN_NS = 'http://www.omg.org/spec/BPMN/20100524/MODEL';
const SVG_NS = 'http://www.w3.org/2000/svg';

/** CPU time spent since `since`, in ms. */
function cpuMs(since: NodeJS.CpuUsage): number {
  const { user, system } = process.cpuUsage(since);
  return (user + system) / 1_000;
}

function timed<T>(run: () => T): [T, number] {
  const started = process.cpuUsage();
  const value = run();
  return [value, cpuMs(started)];
}

function keyOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    return error instanceof InterchangeImportError
      ? error.messageKey
      : String(error);
  }
  return undefined;
}

const manyPrefixes = Array.from(
  { length: 1_000 },
  (_, index) => ` xmlns:p${index}="urn:p${index}"`
).join('');

describe('the interchange readers stay linear on hostile files', () => {
  // 1. A copied scope per declaring element: SVG 28.6 s / 284 MiB, BPMN 9.1 s.
  it('resolves namespaces in one lookup per name, however many are declared', () => {
    const svg = `<svg xmlns="${SVG_NS}"${manyPrefixes}>${'<g xmlns:q="x"/>'.repeat(2_500)}</svg>`;
    const [, svgMs] = timed(() => parseSvgSketch(svg, {}));
    expect(svgMs).toBeLessThan(BUDGET_MS);

    const bpmn = `<definitions xmlns="${BPMN_NS}"${manyPrefixes} id="D"><process id="P">${'<task xmlns:q="x"/>'.repeat(2_500)}</process></definitions>`;
    const [, bpmnMs] = timed(() => BPMN_XML_IMPORT.run(bpmn, {}));
    expect(bpmnMs).toBeLessThan(BUDGET_MS);
  });

  // 2. `findLastIndex` per orphan close tag: 4.3 s for 68 KiB.
  it('answers an orphan close tag without searching the stack', () => {
    const source = '<a>'.repeat(10_000) + '</b>'.repeat(10_000);
    const [document, ms] = timed(() => readXml(source));
    expect(document.notes.length).toBeGreaterThan(100);
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  // 3. No cap: 1 MiB of `<a/>` was 2.9 s / 140 MiB, 2.3 MiB of text filled the
  // heap.
  it('refuses past its node and character caps, while reading', () => {
    expect([XML_MAX_NODES, XML_MAX_CHARACTERS]).toEqual([200_000, 2 * 2 ** 20]);
    const key = XML_READ_TOO_LARGE[0];

    const nodes = `<mxGraphModel><root>${'<a/>'.repeat(XML_MAX_NODES)}</root></mxGraphModel>`;
    expect(keyOf(() => UML_DRAWIO_IMPORT.run(nodes, {}))).toBe(key);
    const text = `<a>${'x'.repeat(XML_MAX_CHARACTERS + 1)}</a>`;
    expect(keyOf(() => readXml(text))).toBe(key);

    // During the read: a million nodes would take seconds to build first.
    const huge = '<r>' + '<a/>'.repeat(1_000_000) + '</r>';
    const [refused, ms] = timed(() =>
      keyOf(() => readXml(huge, { maxNodes: 10 }))
    );
    expect(refused).toBe(key);
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  // 4. A lazy `[\s\S]*?` per unclosed `<diagram>`: 15 s for 352 KiB.
  it('finds a draw.io payload with two linear searches', async () => {
    const source = '<mxfile>' + '<diagram>x'.repeat(35_000);
    const started = process.cpuUsage();
    await expect(decodeDrawio(source)).rejects.toMatchObject({
      messageKey: UML_DRAWIO_DECODE_ERRORS.emptyDiagram[0],
    });
    expect(cpuMs(started)).toBeLessThan(BUDGET_MS);
  });

  // 5. A copy of the bag per kept entry: 20 000 children 13.8 s, 20 000
  // unknown attributes past two minutes.
  it('keeps foreign children and attributes in place', () => {
    const children = `<definitions xmlns="${BPMN_NS}" xmlns:x="urn:x" id="D"><process id="P"><task id="T">${'<x:foo/>'.repeat(10_000)}</task></process></definitions>`;
    const [, childrenMs] = timed(() => BPMN_XML_IMPORT.run(children, {}));
    expect(childrenMs).toBeLessThan(BUDGET_MS);

    const attrs = Array.from({ length: 10_000 }, (_, i) => ` a${i}="v"`).join(
      ''
    );
    const attributes = `<definitions xmlns="${BPMN_NS}" id="D"><process id="P"><task id="T"${attrs}/></process></definitions>`;
    const [, attrsMs] = timed(() => BPMN_XML_IMPORT.run(attributes, {}));
    expect(attrsMs).toBeLessThan(BUDGET_MS);
  });

  // 6. `READ_ATTRS.constructor` was `Object`: an untyped TypeError.
  it('reads an element named after an Object.prototype member', async () => {
    const source = `<definitions xmlns="${BPMN_NS}" id="D"><process id="P"><task id="A"/><task id="B"/><constructor id="C" sourceRef="A" targetRef="B"/><toString id="E"/></process></definitions>`;
    const result = await BPMN_XML_IMPORT.run(source, {});
    expect(result.elements.length).toBeGreaterThan(0);
  });

  // 7a. Conformant mode kept reading after its first note: 20 000 notes, 0.9 s.
  it('stops a conformant read at its first note', () => {
    const source = `<definitions xmlns="${BPMN_NS}" id="D">${'<a b>'.repeat(20_000)}</definitions>`;
    const [document, ms] = timed(() => readXml(source, { conformant: true }));
    expect(document.notes).toHaveLength(1);
    expect(ms).toBeLessThan(BUDGET_MS);
  });

  // 7b. The sanitizer built a view of the WHOLE tree, then cut at the depth.
  it('never reads what lies below the depth cut or a removed element', () => {
    const poisoned = (): XmlNode =>
      ({
        name: 'g',
        prefix: '',
        local: 'g',
        get attrs(): never {
          throw new Error('read past the cut');
        },
        children: [],
        range: [0, 0],
      }) as XmlNode;
    const node = (name: string, children: XmlNode[]): XmlNode => ({
      name,
      prefix: '',
      local: name,
      attrs: Object.create(null),
      children,
      range: [0, 0],
    });
    let deep = node('g', [poisoned()]);
    for (let depth = 0; depth < 300; depth += 1) deep = node('g', [deep]);
    const root = node('svg', [deep, node('script', [poisoned()])]);
    root.attrs.xmlns = SVG_NS;

    const { report } = sanitizeSvgNode(root);
    expect(report.tooDeep).toBe(true);
    expect(report.removed).toEqual([{ element: 'script' }]);
  });

  // 8. `image-set("…")` names a URL without `url(`.
  it('refuses image-set like url()', () => {
    expect(
      isSafeSvgValue('background:image-set("https://x.test/a.png" 1x)')
    ).toBe(false);
    expect(isSafeSvgValue('background:-webkit-image-set("a.png" 1x)')).toBe(
      false
    );
  });

  // 9. `Math.min(...xs)` and a recursive serializer: RangeError past ~100 000.
  it('bounds a polygon and serializes a deep tree without the call stack', () => {
    const polygon = `<svg xmlns="${SVG_NS}"><polygon points="${'0 0 9 9 '.repeat(100_000)}"/></svg>`;
    expect(parseSvgSketch(polygon, {}).elements).toHaveLength(1);

    const depth = 100_000;
    const deep = readXml('<a>'.repeat(depth) + '</a>'.repeat(depth));
    // `<a/>` innermost, `<a>…</a>` around it.
    expect(serializeXmlNode(deep.root!)).toHaveLength((depth - 1) * 7 + 4);
  });

  /* ── Counter-review of 49aa247ce: the UML readers ─────────────────── */

  // U1. `<<([^>]*)>>` re-scanned the line per unclosed `<<`: 80 KiB 6.5 s
  // (PlantUML) and 40 KiB 1.3 s (`stereotypesOf`). Then a size cap.
  it('reads unclosed guillemets in linear time, and caps PlantUML', async () => {
    const started = process.cpuUsage();
    await UML_PLANTUML_IMPORT.run('class A ' + '<'.repeat(80_000), {});
    expect(cpuMs(started)).toBeLessThan(BUDGET_MS);
    const [, ms] = timed(() => stereotypesOf('<'.repeat(80_000)));
    expect(ms).toBeLessThan(BUDGET_MS);

    expect(
      keyOf(() => UML_PLANTUML_IMPORT.run('x'.repeat(2 ** 20 + 1), {}))
    ).toBe('com.labre.uml.import.plantuml.too-large');
  });

  // U2. `/<[^>]*>/g` on a label of repeated `<`: 40 KiB 1.2 s.
  it("strips a draw.io label's tags in linear time", () => {
    const [lines, ms] = timed(() => drawioCompartments('<'.repeat(80_000)));
    expect(lines).toHaveLength(1);
    expect(ms).toBeLessThan(BUDGET_MS);
    expect(drawioCompartments('a<b>c<d')).toEqual([['ac<d']]);
  });

  // U3. Each note copied a name the file chose: a 20 000-character name and
  // 20 000 valueless attributes were 20 000 notes, 400 MB of JSON, 2.5 s.
  it('quotes a name to 64 characters and lists 100 notes at most', () => {
    const source = `<${'a'.repeat(20_000)}${' b'.repeat(20_000)}/>`;
    const { notes } = readXml(source);
    expect(notes).toHaveLength(101);
    expect(notes.at(-1)).toMatch(/^\+19900 more/);
    expect(JSON.stringify(notes).length).toBeLessThan(20_000);
  });

  // U4. `readPackage`, `consumeSubtree` and `sweep` recurse: 5 000 nested
  // packages were a bare RangeError.
  it('refuses an XMI file nested past its depth cap, keyed', () => {
    const depth = 5_000;
    const source =
      '<xmi:XMI xmlns:xmi="http://www.omg.org/spec/XMI/20131001" xmlns:uml="http://www.omg.org/spec/UML/20131001"><uml:Model xmi:id="m" name="M">' +
      '<packagedElement xmi:type="uml:Package" name="p">'.repeat(depth) +
      '</packagedElement>'.repeat(depth) +
      '</uml:Model></xmi:XMI>';
    expect(keyOf(() => UML_XMI_IMPORT.run(source, {}))).toBe(
      UML_XMI_ERRORS.tooDeep[0]
    );
    expect(XMI_MAX_DEPTH).toBe(1_000);
  });

  // U5. `Math.min(...)` / `Math.max(...)` over a file's values: 130 000 UML
  // classes were a RangeError. Held on the source of every package with an
  // `./interchange` entry, because a runtime case needs 3 s of layout.
  it('spreads no file-sized array into Math.min or Math.max', () => {
    const offenders: string[] = [];
    for (const pkg of [
      'blocks/surface/src/extensions',
      'gfx/bpmn/src',
      'gfx/c4/src',
      'gfx/uml/src',
      'gfx/wardley/src',
    ]) {
      const dir = join(ROOT, 'packages/affine', pkg);
      for (const file of readdirSync(dir, {
        recursive: true,
        encoding: 'utf8',
      })) {
        if (!file.endsWith('.ts') || file.includes('__tests__')) continue;
        const text = readFileSync(join(dir, file), 'utf8');
        // A leading argument does not hide the spread: `Math.max(1, ...xs)`.
        if (/Math\.(?:min|max)\([^)]*\.\.\./.test(text)) {
          offenders.push(`${pkg}/${file}`);
        }
      }
    }
    // Fixed-size arrays the file cannot grow: the legend's four Porter
    // arrows, a label's anchor candidates.
    expect(offenders.sort()).toEqual([
      'gfx/wardley/src/export.ts',
      'gfx/wardley/src/legend-elements.ts',
    ]);
  });

  // B1. The BPMN sketch recogniser matched every stroke and every text
  // against every node: 20 000 named circles were 4·10⁸ distance checks.
  // Past its cap the picture is the shared sketch; at the cap it stays fast.
  it('recognises a BPMN sketch within its cap, and sketches past it', async ({
    annotate,
  }) => {
    // Keep the first attempt visible even when the CI reporter folds a retry
    // into a pass (#933). The duration of the entire test is wall time.
    const checkBudget = async (scenario: string, ms: number) => {
      if (ms >= BUDGET_MS || process.env['BPMN_TIMINGS']) {
        await annotate(
          `BPMN ${scenario}: ${ms} ms CPU (budget ${BUDGET_MS} ms)`
        );
      }
      expect(ms, scenario).toBeLessThan(BUDGET_MS);
    };
    const named = (count: number) =>
      Array.from(
        { length: count },
        (_, i) =>
          `<circle cx="${i * 40}" cy="20" r="9"/><text x="${i * 40}" y="45">e${i}</text>`
      ).join('');
    const past = `<svg xmlns="${SVG_NS}">${named(20_000)}</svg>`;
    const [pastRead, pastMs] = timed(() => BPMN_SVG_IMPORT.run(past, {}));
    await checkBudget('past the cap', pastMs);
    expect(await pastRead).toEqual(parseSvgSketch(past, {}));

    const line = '<line x1="0" y1="20" x2="40" y2="20"/>';
    // One past each cap alone: the file above is past both, so either could go
    // without failing it.
    for (const drawing of [named(501), `${named(500)}${line.repeat(1_501)}`]) {
      const source = `<svg xmlns="${SVG_NS}">${drawing}</svg>`;
      expect(await BPMN_SVG_IMPORT.run(source, {})).toEqual(
        parseSvgSketch(source, {})
      );
    }

    const lines = line.repeat(1_500);
    const at = `<svg xmlns="${SVG_NS}">${named(500)}${lines}</svg>`;
    const [atRead, atMs] = timed(() => BPMN_SVG_IMPORT.run(at, {}));
    await checkBudget('at the cap', atMs);
    expect((await atRead).elements.length).toBeGreaterThan(500);

    // Under the caps, the worst header case: 250 nearly stacked frames, half
    // their circles inside and half far away (so no frame holds every node:
    // no pool, 250 lanes), and 2 000 texts in every lane's header band but
    // right of its nodes, so each text tries every lane. Was texts × lanes ×
    // nodes: 2.0 s for the recogniser alone, 0.11 s after.
    const frames = Array.from({ length: 250 }, (_, i) => {
      const circle =
        i % 2
          ? `<circle cx="${i / 10 + 15}" cy="${i / 10 + 200}" r="9"/>`
          : `<circle cx="${5_000 + i * 40}" cy="5000" r="9"/>`;
      return `<rect x="${i / 10}" y="${i / 10}" width="400" height="400"/>${circle}`;
    }).join('');
    const headers = '<text x="35" y="300">h</text>'.repeat(2_000);
    const lanes = `<svg xmlns="${SVG_NS}">${frames}${headers}</svg>`;
    const [, lanesMs] = timed(() => BPMN_SVG_IMPORT.run(lanes, {}));
    await checkBudget('stacked lanes', lanesMs);
  });

  // B2. Each arrowhead is attached to the flow whose stroke ends closest to
  // it (#783), and the first version sorted the flows of each head with a
  // comparator that rebuilt an array per comparison: heads × flows × log.
  // Worst case under the caps: 499 events in a ring around one task, each
  // reached from it and leaving to it (998 flows), and 1 002 arrowheads at
  // the task, so each head weighs every flow. Was about 260 ms for the
  // matching alone; one pass per head now.
  it('attaches every arrowhead to its flow in one pass per head', async () => {
    const ring = Array.from({ length: 499 }, (_, i) => {
      const angle = (2 * Math.PI * i) / 499;
      const x = 5_000 + 2_000 * Math.cos(angle);
      const y = 5_000 + 2_000 * Math.sin(angle);
      return (
        `<circle cx="${x}" cy="${y}" r="15"/>` +
        `<line x1="5050" y1="5030" x2="${x}" y2="${y}"/>` +
        `<line x1="${x}" y1="${y}" x2="5050" y2="5030"/>`
      );
    }).join('');
    const task = '<rect x="5000" y="5000" width="100" height="60" rx="10"/>';
    const heads = '<line x1="4980" y1="5030" x2="4990" y2="5030"/>'.repeat(
      1_002
    );
    const source = `<svg xmlns="${SVG_NS}">${task}${ring}${heads}</svg>`;
    const [read, ms] = timed(() => BPMN_SVG_IMPORT.run(source, {}));
    expect(ms).toBeLessThan(BUDGET_MS);
    // Every ring event is both reached and left: back to the sketch, flows
    // and heads with them.
    const notes = (await read).report.notes.map(note => note.messageKey);
    expect(notes).toContain('com.labre.bpmn.import.svg.remark.through-events');
  });

  // U6. A `querySelector('tspan')` per `<text>` rebuilt its subtree each time.
  it("finds each Wardley text's first span in one pass", async () => {
    const texts = '<text x="1" y="1"><tspan>a</tspan></text>'.repeat(200);
    const descendants = vi.spyOn(XmlElement.prototype, 'descendants');
    try {
      await WARDLEY_SVG_IMPORT.run(`<svg xmlns="${SVG_NS}">${texts}</svg>`, {});
      expect(descendants.mock.calls.length).toBeLessThan(50);
    } finally {
      descendants.mockRestore();
    }
  });

  // U7. `Object.assign({...}, …)` set the residue's prototype when a scope
  // was the id `__proto__`, and its attributes were lost in silence.
  it('keeps residue attributes filed under the id __proto__', () => {
    const foreign = {
      orphan: { id: 'orphan', attrs: { ['__proto__']: { a: '1' } } },
    };
    const [first] = umlElementsWithForeign(
      [{ type: 'shape', interchange: { xmi: { id: 'frame' } } }],
      foreign,
      'xmi'
    );
    const attrs = (
      first!.interchange as Record<string, { attrs: Record<string, unknown> }>
    ).xmi.attrs;
    expect(Object.hasOwn(attrs, '__proto__')).toBe(true);
  });

  // U8. `STATE_KIND_OF_STEREOTYPE['constructor']` was `Object`: the
  // stereotype was taken for a glyph and dropped.
  it('keeps a <<constructor>> stereotype on a PlantUML state', async () => {
    const { elements } = await UML_PLANTUML_IMPORT.run(
      '@startuml\nstate S <<constructor>>\nstate T\nS --> T\n@enduml',
      {}
    );
    expect(JSON.stringify(elements)).toContain('«constructor»');
  });
});
