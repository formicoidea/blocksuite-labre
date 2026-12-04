import { describe, expect, it } from 'vitest';

import { edgyDynamicElements } from '../interchange-headless';
import { edgyDynamicTemplate } from '../templates';

/**
 * PARITY — the EDGY dynamic board a host with no editor places
 * (`edgyDynamicElements`, on `./interchange`) is the board `edgy.insertDynamic`
 * inserts: one builder (`templates/dynamic-elements.ts`), wrapped once into the
 * template snapshot and once into toolbox-contract elements.
 *
 * **What it would catch**: the template gaining an element, a prop or a word
 * the headless builder does not (or the other way round); a text left as a
 * snapshot `Y.Text` on the headless side, which `addElement` would store as an
 * object; an offset applied to the background and not to its nodes.
 */

type Json = Record<string, unknown>;

/** The metamodel's twelve nodes and twenty-four canonical relations. */
const WORDS = 12 + 24;
const AT = { x: 300, y: -40 };

const snapshotElements = (
  edgyDynamicTemplate.content as unknown as {
    blocks: { children: { props: { elements: Record<string, Json> } }[] };
  }
).blocks.children[0].props.elements;

/** A snapshot element as `addElement` takes it: plain text, no index. */
function plain({ index: _index, ...el }: Json): Json {
  const text = el.text as { delta?: { insert: string }[] } | undefined;
  return text?.delta
    ? { ...el, text: text.delta.map(d => d.insert).join('') }
    : el;
}

const shifted = (xywh: unknown, dx: number, dy: number) => {
  const [x, y, w, h] = JSON.parse(String(xywh)) as number[];
  return [x + dx, y + dy, w, h];
};

describe('edgyDynamicElements', () => {
  it('is the inserted template, element for element', () => {
    const headless = edgyDynamicElements();
    expect(headless.map(el => el.id)).toEqual(Object.keys(snapshotElements));
    expect(headless).toEqual(Object.values(snapshotElements).map(plain));
  });

  it('writes every word as a plain string', () => {
    const texts = edgyDynamicElements()
      .map(el => el.text)
      .filter(text => text !== undefined);
    expect(texts.length).toBe(WORDS);
    expect(texts.every(text => typeof text === 'string')).toBe(true);
  });

  it('places the whole board at `at`, connectors following their ends', () => {
    const origin = edgyDynamicElements();
    const moved = edgyDynamicElements(AT);
    moved.forEach((el, i) => {
      const before = origin[i];
      if (el.xywh === undefined) {
        expect(el).toEqual(before);
        return;
      }
      expect(JSON.parse(String(el.xywh))).toEqual(
        shifted(before?.xywh, AT.x, AT.y)
      );
    });
    const ids = new Set(moved.map(el => el.id));
    for (const el of moved.filter(el => el.type === 'connector')) {
      expect(ids.has((el.source as { id: string }).id)).toBe(true);
      expect(ids.has((el.target as { id: string }).id)).toBe(true);
    }
  });

  it('resolves its words through `wording`', () => {
    const texts = edgyDynamicElements(undefined, key => `fr:${key}`).map(
      el => el.text
    );
    expect(
      texts.filter(t => typeof t === 'string' && t.startsWith('fr:com.labre.'))
    ).toHaveLength(WORDS);
  });
});
