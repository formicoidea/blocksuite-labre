import { describe, expect, it } from 'vitest';

import { BPMN_SVG_IMPORT_REMARKS } from '../svg-remarks.js';
import { importBpmnSvg } from '../svg-import.js';

/**
 * Four wrong guesses of the BPMN SVG sketch recogniser, found in review of
 * the PR that introduced it (#783), each driven through the real import path.
 *
 * Why this spec exists: none of them crashed, so none was caught. An exported
 * picture's full-canvas white background was taken for the pool and the real
 * pool came back as a plain rectangle; a node drawn outside every lane band
 * belonged to no lane, and lanes that did not cover the pool shifted every
 * boundary once the pool laid them as weights; a circle both reached and left
 * by flows was typed a start event, which the BPMN rules then flag; and with
 * no pool frame, a group box drawn inside a lane became a third, overlapping
 * lane. Lane membership was asserted nowhere: here each node's lane is.
 */

type Result = ReturnType<typeof importBpmnSvg>;
const ofType = (result: Result, type: string) =>
  result.elements.filter(props => props.type === type);
const box = (xywh: unknown) => JSON.parse(String(xywh)) as number[];
const kinds = (result: Result) =>
  ofType(result, 'bpmnNode')
    .map(node => String(node.kind))
    .sort();
const leftovers = (result: Result) =>
  result.elements.filter(
    props => props.role === undefined && props.type !== 'text'
  );
const keys = (result: Result) =>
  result.report.notes.map(note => note.messageKey);

const svg = (body: string, w = 900, h = 400) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>P</title>${body}</svg>`;

/** start → task → end, centred on y, inside whatever frames the case adds. */
const chain = (y: number) => `
  <circle cx="110" cy="${y}" r="15" fill="#fff" stroke="#000"/>
  <line x1="125" y1="${y}" x2="200" y2="${y}" stroke="#000"/>
  <rect x="200" y="${y - 30}" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>
  <line x1="320" y1="${y}" x2="400" y2="${y}" stroke="#000"/>
  <circle cx="415" cy="${y}" r="15" fill="#fff" stroke="#000" stroke-width="3"/>`;

const BACKGROUND = `<rect x="0" y="0" width="900" height="400" fill="#ffffff"/>`;

/**
 * Each node's lane, left to right, by the bands the pool paints from its lane
 * weights — the membership a reader of the board sees.
 */
function laneOfEachNode(result: Result): number[] {
  const [pool] = ofType(result, 'bpmnPool');
  const lanes = (pool.lanes ?? []) as { size: number }[];
  const [, py, , ph] = box(pool.xywh);
  const total = lanes.reduce((sum, lane) => sum + lane.size, 0);
  let top = py;
  const bands = lanes.map(lane => {
    const band = [top, top + (lane.size / total) * ph];
    top = band[1];
    return band;
  });
  return ofType(result, 'bpmnNode')
    .map(node => box(node.xywh))
    .sort((a, b) => a[0] - b[0])
    .map(([, y, , h]) => {
      const cy = y + h / 2;
      const holding = bands.filter(([a, b]) => cy >= a && cy <= b);
      expect(holding).toHaveLength(1);
      return bands.indexOf(holding[0]);
    });
}

describe('a filled background with no outline is never the pool (#783)', () => {
  const POOL = `
    <rect x="20" y="20" width="860" height="360" fill="none" stroke="#000"/>
    <rect x="20" y="20" width="30" height="360" fill="none" stroke="#000"/>
    <rect x="50" y="20" width="830" height="180" fill="none" stroke="#000"/>
    <rect x="50" y="200" width="830" height="180" fill="none" stroke="#000"/>
    ${chain(100)}`;

  it('without the background, the pool frame is the pool and nothing is left over', () => {
    const result = importBpmnSvg(svg(POOL));
    expect(leftovers(result)).toEqual([]);
  });

  it('with a white background first, the outlined frame is the pool and the background goes with it', () => {
    const plain = importBpmnSvg(svg(POOL));
    const result = importBpmnSvg(svg(BACKGROUND + POOL));
    const [pool] = ofType(result, 'bpmnPool');
    expect(box(pool.xywh)[0]).toBeGreaterThan(0);
    expect(pool.xywh).toEqual(ofType(plain, 'bpmnPool')[0].xywh);
    expect((pool.lanes as unknown[]).length).toBe(2);
    // Neither the real pool frame nor the background arrives as a rectangle.
    expect(leftovers(result)).toEqual([]);
  });

  it('with no pool frame, the background does not swallow the lanes', () => {
    const result = importBpmnSvg(
      svg(`${BACKGROUND}
        <rect x="20" y="20" width="860" height="180" fill="none" stroke="#000"/>
        <rect x="20" y="200" width="860" height="180" fill="none" stroke="#000"/>
        ${chain(100)}
        <rect x="200" y="260" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>`)
    );
    const [pool] = ofType(result, 'bpmnPool');
    expect((pool.lanes as unknown[]).length).toBe(2);
  });
});

describe('every node belongs to exactly one lane, the one it is drawn in (#783)', () => {
  // Two lanes cover y 20..300 of a pool running to 380. "Pack" sits just
  // inside the second lane's top; "Ship" is drawn below both lanes.
  const SKETCH = svg(`
    <rect x="20" y="20" width="860" height="360" fill="none" stroke="#000"/>
    <rect x="50" y="20" width="830" height="140" fill="none" stroke="#000"/>
    <rect x="50" y="160" width="830" height="140" fill="none" stroke="#000"/>
    <text x="35" y="90" font-size="12" transform="rotate(-90 35 90)">A</text>
    <text x="35" y="230" font-size="12" transform="rotate(-90 35 230)">B</text>
    <circle cx="110" cy="90" r="15" fill="#fff" stroke="#000"/>
    <text x="110" y="125" font-size="12" text-anchor="middle">Start</text>
    <line x1="125" y1="90" x2="200" y2="180" stroke="#000"/>
    <rect x="200" y="150" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>
    <text x="260" y="185" font-size="12" text-anchor="middle">Pack</text>
    <line x1="320" y1="180" x2="400" y2="340" stroke="#000"/>
    <rect x="400" y="310" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>
    <text x="460" y="345" font-size="12" text-anchor="middle">Ship</text>
    <line x1="520" y1="340" x2="600" y2="230" stroke="#000"/>
    <circle cx="615" cy="230" r="15" fill="#fff" stroke="#000" stroke-width="3"/>
    <text x="615" y="265" font-size="12" text-anchor="middle">Done</text>`);

  it('reads each node in the lane it is drawn in, and one below every lane in the nearest', () => {
    const result = importBpmnSvg(SKETCH);
    // Left to right: Start, Pack, Ship, Done.
    expect(laneOfEachNode(result)).toEqual([0, 1, 1, 1]);
  });

  it('lays the lanes end to end over the pool, so nothing is said about gaps or drift', () => {
    const notes = keys(importBpmnSvg(SKETCH));
    expect(notes).not.toContain('com.labre.bpmn.import.remark.lane-gap');
    expect(notes).not.toContain('com.labre.bpmn.import.remark.lane-drift');
  });
});

describe('a circle both reached and left by flows stays a sketch (#783)', () => {
  const SKETCH = svg(`
    <circle cx="60" cy="100" r="15" fill="#fff" stroke="#000"/>
    <line x1="75" y1="100" x2="145" y2="100" stroke="#000"/>
    <circle cx="160" cy="100" r="15" fill="#fff" stroke="#000"/>
    <line x1="175" y1="100" x2="240" y2="100" stroke="#000"/>
    <polygon points="232,95 240,100 232,105" fill="#000"/>
    <rect x="240" y="70" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>
    <line x1="360" y1="100" x2="430" y2="100" stroke="#000"/>
    <circle cx="445" cy="100" r="15" fill="#fff" stroke="#000" stroke-width="3"/>`);

  it('types no second start event, and keeps the rest of the process', () => {
    const result = importBpmnSvg(SKETCH);
    expect(kinds(result)).toEqual(['endEvent', 'startEvent', 'task']);
    expect(ofType(result, 'connector')).toHaveLength(1);
  });

  it('gives the circle and its two flows back to the sketch, and says why', () => {
    const result = importBpmnSvg(SKETCH);
    // The circle, the two lines and the arrowhead of the flow into the
    // task: drawn at the task, which stays, the head still goes with its
    // flow, so the sketched flow keeps its direction (review of #783).
    expect(leftovers(result)).toHaveLength(4);
    const note = result.report.notes.find(
      ({ messageKey }) =>
        messageKey === BPMN_SVG_IMPORT_REMARKS.throughEvents[0]
    );
    expect(note?.messageParams).toEqual({ count: 1 });
    expect(note?.message).toContain('1 circle(s)');
  });
});

describe('with no pool frame, a group box inside a lane is not a lane (#783)', () => {
  const SKETCH = svg(`
    <rect x="20" y="20" width="860" height="180" fill="none" stroke="#000"/>
    <rect x="20" y="200" width="860" height="180" fill="none" stroke="#000"/>
    <rect x="180" y="50" width="160" height="100" fill="none" stroke="#000" stroke-dasharray="4 2"/>
    ${chain(100)}
    <rect x="200" y="260" width="120" height="60" rx="10" fill="#fff" stroke="#000"/>`);

  it('reads the two outermost frames as the lanes', () => {
    const result = importBpmnSvg(SKETCH);
    const [pool] = ofType(result, 'bpmnPool');
    expect((pool.lanes ?? []) as unknown[]).toHaveLength(2);
    // The group box stays a sketch.
    expect(leftovers(result)).toHaveLength(1);
  });
});
