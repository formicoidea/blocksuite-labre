import { LEGEND_ROLE } from '@labre/affine-block-surface/interchange';
import type { CommandLegendEntry } from '@labre/std';
import { describe, expect, test } from 'vitest';

import { wardleyCommands } from '../commands';
import { wardleyLegendElements } from '../interchange-headless';
import { WARDLEY_LEGEND_SUBSCRIPTIONS } from '../legend-elements';
import { WARDLEY_METHOD, WARDLEY_METHOD_TAG_ID } from '../natures';
import { WARDLEY_ROLE } from '../roles';
import { type Added, BOARD_XYWH, legendOf, roled } from './legend-stub';

/**
 * PARITY — the legend a host with no editor builds (`wardleyLegendElements`,
 * the workspace connector's) is the legend the editor's Legend button draws.
 *
 * Two writers walk one description: the platform's `legendPieces` layout and
 * `legendSectionsFor` derivation, and Wardley's swatch, row and extra builders
 * (`legend-elements.ts`), which `legend.ts` turns into the editor's `draw`.
 * What is spelled twice is held here: the command order and categories the
 * headless derivation reads (`WARDLEY_LEGEND_SUBSCRIPTIONS`, a projection of
 * `commands.ts`, which an editor-free entry cannot import), and the result,
 * element for element, against the REAL `createBoardLegend` over the REAL
 * commands (`legend-stub.ts`).
 *
 * **What it would catch**: a command reordered, re-filed or given a legend row
 * without the headless table following; a swatch or an extra changed on one
 * side only; a placement that drifts from the button's (bottom-left, inside
 * the map, never over its middle).
 */

/** The editor's stub mints `'x'` for every id: compare on that footing. */
function comparable(elements: readonly Added[]): Added[] {
  return elements.map(({ id: _id, tags: _tags, ...props }) => {
    const out: Added = { ...props };
    for (const end of ['source', 'target'] as const) {
      const value = props[end] as { id?: string } | undefined;
      if (value && 'id' in value) out[end] = { ...value, id: 'x' };
    }
    return out;
  });
}

const method = (valueId?: string) => ({
  role: WARDLEY_ROLE.method,
  ...(valueId ? { tags: { [WARDLEY_METHOD_TAG_ID]: [valueId] } } : {}),
});

const EVERY_ROLE = Object.values(WARDLEY_ROLE).map(role => roled(role));

const BOARDS: { name: string; onMap: Added[]; variant?: string }[] = [
  { name: 'an empty map', onMap: [] },
  {
    name: 'components and links',
    onMap: [roled(WARDLEY_ROLE.component), roled(WARDLEY_ROLE.dependency)],
  },
  {
    name: 'methods in use',
    onMap: [method(WARDLEY_METHOD.buy), method(WARDLEY_METHOD.pioneers)],
  },
  { name: 'every role', onMap: EVERY_ROLE },
  { name: 'an opportunity sheet', onMap: EVERY_ROLE, variant: 'opportunity' },
  {
    name: 'an evolution sheet with a porter',
    onMap: [roled(WARDLEY_ROLE.porter)],
    variant: 'evolution-gradient',
  },
];

describe('the headless Wardley legend', () => {
  test('its subscriptions are the commands’ legend rows, in order', () => {
    const projected = wardleyCommands
      .filter(command => command.legend)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map(command => {
        const legend = command.legend as
          | CommandLegendEntry
          | CommandLegendEntry[];
        const first = Array.isArray(legend) ? legend[0] : legend;
        return [first?.role, command.category];
      });
    expect(WARDLEY_LEGEND_SUBSCRIPTIONS.map(row => [...row])).toEqual(
      projected
    );
  });

  test.each(BOARDS)(
    'draws what the Legend button draws on $name',
    ({ onMap, variant }) => {
      const headless = wardleyLegendElements(
        { xywh: BOARD_XYWH, variant },
        onMap
      );
      const group = headless.at(-1);
      expect(group).toMatchObject({ type: 'group', role: LEGEND_ROLE });
      expect(
        comparable(headless.slice(0, -1)),
        'the box, element for element'
      ).toEqual(legendOf(onMap, (variant ?? 'classic') as never));
    }
  );

  test('the group holds every element, and the ids are unique', () => {
    const elements = wardleyLegendElements({ xywh: BOARD_XYWH }, EVERY_ROLE);
    const ids = elements.map(el => el.id);
    expect(new Set(ids).size).toBe(ids.length);
    const group = elements.at(-1);
    expect(Object.keys((group?.['children'] ?? {}) as object)).toEqual(
      ids.slice(0, -1)
    );
    // The market's triangle names its dots by their local ids.
    const local = new Set(ids);
    for (const el of elements.filter(el => el.type === 'connector')) {
      const ends = [el['source'], el['target']] as { id?: string }[];
      for (const end of ends) if (end.id) expect(local.has(end.id)).toBe(true);
    }
  });

  test('a method swatch carries its method, as addElement takes tags', () => {
    const elements = wardleyLegendElements({ xywh: BOARD_XYWH }, [
      method(WARDLEY_METHOD.settlers),
    ]);
    expect(
      elements.filter(
        el =>
          (el['tags'] as Record<string, string[]> | undefined)?.[
            WARDLEY_METHOD_TAG_ID
          ]?.[0] === WARDLEY_METHOD.settlers
      )
    ).toHaveLength(1);
  });

  test('it sits bottom-left inside the map, beside what the map draws', () => {
    const [box] = wardleyLegendElements(
      { xywh: '[100,200,1600,900]' },
      EVERY_ROLE
    );
    const [x, y, , h] = JSON.parse(String(box?.['xywh'])) as number[];
    expect(x).toBe(150);
    expect((y ?? 0) + (h ?? 0)).toBe(200 + 900 - 56);
  });

  test('a previous legend on the map is not listed, nor counted', () => {
    const clean = wardleyLegendElements({ xywh: BOARD_XYWH }, []);
    const withOld = wardleyLegendElements({ xywh: BOARD_XYWH }, [
      { role: LEGEND_ROLE },
      {},
    ]);
    expect(withOld).toEqual(clean);
  });

  test('the wording resolves every word the box writes', () => {
    const texts = wardleyLegendElements(
      { xywh: BOARD_XYWH, variant: 'benefit' },
      [roled(WARDLEY_ROLE.component), roled(WARDLEY_ROLE.porter)],
      key => `fr:${key}`
    )
      .filter(el => el.type === 'text')
      .map(el => String(el['text']));
    expect(texts).toContain('fr:com.labre.wardley.legend.title');
    expect(texts).toContain('fr:com.labre.catalogue.category.nodes');
    expect(texts).toContain('fr:com.labre.wardley.legend.desc.component');
    expect(texts).toContain('fr:com.labre.wardley.legend.gradient.benefit');
    expect(texts).toContain('fr:com.labre.wardley.legend.porter.title');
    // Notation letters are not words.
    expect(texts).toContain('R/L/E');
  });
});
