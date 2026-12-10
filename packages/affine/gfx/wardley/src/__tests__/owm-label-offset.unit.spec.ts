import {
  evaluateRules,
  type SerializedElementProps,
} from '@labre/affine-block-surface';
import { BOARD_SVG_MARKER_VERSION } from '@labre/affine-block-surface/interchange';
import { Bound } from '@labre/global/gfx';
import type {
  ForeignInterchange,
  GfxPrimitiveElementModel,
} from '@labre/std/gfx';
import { describe, expect, it } from 'vitest';

import {
  exportWardleyOwm,
  OWM_DEFAULT_MAP_HEIGHT,
  OWM_DEFAULT_MAP_WIDTH,
  OWM_SCOPE,
  OWM_TAIL_ATTR,
  WARDLEY_OWM_FORMAT_ID,
} from '../export';
import { importWardleyOwm } from '../import';
import { exportWardleyRendererJson } from '../renderer-json-export';
import { WARDLEY_ROLE } from '../roles';
import { WARDLEY_RULES } from '../rules';
import { importWardleySvg } from '../svg-import';
import { boardFromProps } from './owm-board-stub';

/**
 * `label [x, y]` on an OWM line is DRAWN: the name sits at that offset, and
 * the export writes the offset back from where the name is.
 *
 * Reported from the Labre AI-connector bench (10/12): the reader kept the
 * offset in the line's carried tail only, so every name was drawn at the
 * default slot right of its node. `wardley.overlapping-artefacts` then flagged
 * a component's own name against a link leaving it down-right — a link that
 * always crosses the default slot — and the author had no way to move the
 * name through the file.
 *
 * The offset is OWM's (`setLabel`, default `[5, -10]`, ×3 for an ecosystem),
 * measured from the toolbox slot so that the default writes nothing. A map
 * imported before this fix still carries `label [...]` in its stored tail:
 * the tail wins while the name sits at the default slot, the drawing wins
 * once the name is moved, and the line never says `label` twice.
 */

const read = (text: string) => importWardleyOwm(text).elements;
const write = (elements: readonly SerializedElementProps[]) =>
  exportWardleyOwm(boardFromProps(elements));
const nameOf = (elements: readonly SerializedElementProps[], text: string) =>
  elements.find(
    props => props.role === WARDLEY_ROLE.label && props.text === text
  )!;
const boxOf = (props: SerializedElementProps) =>
  Bound.deserialize(String(props.xywh));
const labelsIn = (line: string) => line.split('label [').length - 1;
const lineOf = (text: string, start: string) =>
  text.split('\n').find(line => line.startsWith(start))!;

/**
 * What `materializeInterchangeImport` does, on plain props: a surface id per
 * element, and a group's children and a connector's ends resolved by source
 * id first, then by the reader's provisional id.
 */
const surface = (elements: readonly SerializedElementProps[]) => {
  const bySource = new Map<string, string>();
  const byLocal = new Map<string, string>();
  const ids = elements.map((props, index) => {
    const id = `s${index + 1}`;
    const source = (
      props.interchange as Record<string, ForeignInterchange> | undefined
    )?.[WARDLEY_OWM_FORMAT_ID]?.id;
    if (source !== undefined && !bySource.has(source)) bySource.set(source, id);
    if (typeof props.id === 'string' && !byLocal.has(props.id)) {
      byLocal.set(props.id, id);
    }
    return id;
  });
  const resolve = (name: string) =>
    bySource.get(name) ?? byLocal.get(name) ?? name;
  return elements.map((props, index) => {
    const out: SerializedElementProps = { ...props, id: ids[index] };
    if (props.type === 'group') {
      out.children = Object.fromEntries(
        Object.keys(props.children as object).map(child => [
          resolve(child),
          true,
        ])
      );
    }
    for (const side of ['source', 'target'] as const) {
      const end = props[side] as { id?: string } | undefined;
      if (end?.id !== undefined) out[side] = { ...end, id: resolve(end.id) };
    }
    return out;
  });
};
/** The id of the group holding `id` among surface props, if any. */
const groupOf = (elements: readonly SerializedElementProps[], id: string) =>
  elements.find(
    props => props.type === 'group' && id in (props.children as object)
  )?.id as string | undefined;

describe('reading `label [x, y]`', () => {
  it('draws the name at the offset, measured from the default slot', () => {
    const plain = boxOf(
      nameOf(read('component Kettle [0.60, 0.40]\n'), 'Kettle')
    );
    const moved = boxOf(
      nameOf(read('component Kettle [0.60, 0.40] label [12, -8]\n'), 'Kettle')
    );

    // [12, -8] is [7, 2] OWM pixels from the default [5, -10], scaled from
    // OWM's 14px name to this canvas' 18.
    expect(moved.x - plain.x).toBeCloseTo((7 * 18) / 14, 6);
    expect(moved.y - plain.y).toBeCloseTo((2 * 18) / 14, 6);
  });

  it('takes the offset out of the carried tail, and keeps the rest', () => {
    const elements = read(
      'component Kettle [0.60, 0.40] label [12, -8] (build) inertia\n'
    );
    const node = elements.find(props => props.type === 'wardleyNode')!;
    const carried = (node.interchange as Record<string, ForeignInterchange>)[
      WARDLEY_OWM_FORMAT_ID
    ];

    expect(carried.attrs?.[OWM_SCOPE.self]?.[OWM_TAIL_ATTR]).toBe(
      ' (build) inertia'
    );
  });

  it('draws a market and an ecosystem name at their offset too', () => {
    // An ecosystem's default is [15, -30] (`increaseLabelSpacing: 3`), so
    // spelling it out moves nothing.
    const plain = read('ecosystem Cloud [0.50, 0.50]\n');
    const spelled = read('ecosystem Cloud [0.50, 0.50] label [15, -30]\n');
    expect(nameOf(spelled, 'Cloud').xywh).toBe(nameOf(plain, 'Cloud').xywh);

    const market = read('market Suppliers [0.30, 0.70] label [5, 4]\n');
    const still = read('market Suppliers [0.30, 0.70]\n');
    expect(
      boxOf(nameOf(market, 'Suppliers')).y - boxOf(nameOf(still, 'Suppliers')).y
    ).toBeCloseTo(18, 6);
  });

  it('leaves it carried on a line OWM never reads one on', () => {
    // `anchor` has no `setLabel` in the reference reader: the modifier is
    // nothing there, so it is nothing here either, and comes back verbatim.
    const elements = read('anchor User [0.95, 0.50] label [40, 40]\n');
    expect(nameOf(elements, 'User').xywh).toBe(
      nameOf(read('anchor User [0.95, 0.50]\n'), 'User').xywh
    );
    expect(write(elements)).toContain(
      'anchor User [0.95, 0.50] label [40, 40]'
    );
  });

  it('leaves an unreadable pair carried, verbatim', () => {
    const text = write(
      read('component Kettle [0.60, 0.40] label [left, up]\n')
    );
    expect(lineOf(text, 'component Kettle')).toBe(
      'component Kettle [0.60, 0.40] label [left, up]'
    );
  });
});

describe('writing it back', () => {
  it('round-trips the offset exactly once, and is a fixed point', () => {
    const file =
      'component Kettle [0.60, 0.40] label [12, -8] (build) inertia\n';
    const once = write(read(file));

    expect(lineOf(once, 'component Kettle')).toBe(
      'component Kettle [0.60, 0.40] label [12, -8] (build) inertia'
    );
    expect(labelsIn(once)).toBe(1);
    expect(write(read(once))).toBe(once);
  });

  it('writes nothing for a name at the default slot', () => {
    expect(
      lineOf(
        write(read('component Kettle [0.60, 0.40] label [5, -10]\n')),
        'component Kettle'
      )
    ).toBe('component Kettle [0.60, 0.40]');
    expect(labelsIn(write(read('ecosystem Cloud [0.50, 0.50]\n')))).toBe(0);
  });

  it('writes nothing for a name that was only renamed', () => {
    // Editing a left-aligned text resizes its box to the words and keeps the
    // top-left corner (`EdgelessTextEditor`): the name did not move.
    const elements = read('component Kettle [0.60, 0.40]\n');
    const name = nameOf(elements, 'Kettle');
    const box = boxOf(name);
    name.xywh = `[${box.x},${box.y},57,22]`;

    expect(lineOf(write(elements), 'component Kettle')).toBe(
      'component Kettle [0.60, 0.40]'
    );
  });

  it('writes where the user moved the name', () => {
    const elements = read('component Kettle [0.60, 0.40]\n');
    const name = nameOf(elements, 'Kettle');
    const box = boxOf(name);
    // 18 canvas units are 14 OWM pixels: [5, -10] becomes [19, -10].
    name.xywh = `[${box.x + 18},${box.y},${box.w},${box.h}]`;

    expect(lineOf(write(elements), 'component Kettle')).toBe(
      'component Kettle [0.60, 0.40] label [19, -10]'
    );
  });

  it('still names a node whose name the offset took far from its slot', () => {
    // Geometry alone matches a name within a few units of a conventional
    // slot. A node keeps the name its file gave it wherever that name sits.
    const text = write(
      read(
        'component Kettle [0.60, 0.40] label [-150, 60]\ncomponent Cup [0.70, 0.80]\nKettle->Cup\n'
      )
    );
    expect(text).toContain('component Kettle [0.60, 0.40] label [-150, 60]');
    expect(text).toContain('Kettle->Cup');
    expect(text).not.toContain('Component 1');
  });
});

describe('which name is whose', () => {
  it('never takes the name an evolved twin owns by place', () => {
    // Kettle's own name, moved by its offset, lands nearer the twin than the
    // twin's own does: the identity pass runs on what place left, so the twin
    // keeps its name and Kettle finds its own.
    const text = write(
      read(
        'component Kettle [0.60, 0.40] label [-60, 20]\nevolve Kettle 0.45\n'
      )
    );

    expect(text).not.toContain('Component 1');
    expect(lineOf(text, 'component Kettle')).toBe(
      'component Kettle [0.60, 0.40] label [-60, 20]'
    );
    expect(text).toContain('evolve Kettle 0.45');
  });

  it('never lets a renamed node reach for a new node’s name', () => {
    const elements = read(
      'component Database [0.50, 0.50]\ncomponent Other [0.20, 0.80]\n'
    );
    // The imported Database is renamed Postgres; a node drawn here, with no
    // file identity, is named Database.
    nameOf(elements, 'Database').text = 'Postgres';
    nameOf(elements, 'Other').text = 'Database';
    const drawn = elements.find(
      props =>
        props.type === 'wardleyNode' &&
        (props.interchange as Record<string, ForeignInterchange> | undefined)?.[
          WARDLEY_OWM_FORMAT_ID
        ]?.id === 'Other'
    )!;
    delete drawn.interchange;

    const text = write(elements);
    expect(text).not.toContain('Component 1');
    expect(lineOf(text, 'component Postgres')).toBe(
      'component Postgres [0.50, 0.50]'
    );
    expect(lineOf(text, 'component Database')).toBe(
      'component Database [0.20, 0.80]'
    );
  });

  // Each name is offset across into the OTHER node's slot: place alone swapped
  // them (round-2 review). The identity constraint keeps each on its own node.
  const CROSSED =
    'component A [0.50, 0.600] label [-70, -10]\ncomponent B [0.50, 0.522] label [-70, -10]\n';

  it('never swaps two names offset into each other’s slot', () => {
    const text = write(read(CROSSED));

    expect(lineOf(text, 'component A')).toBe(
      'component A [0.50, 0.60] label [-70, -10]'
    );
    expect(lineOf(text, 'component B')).toBe(
      'component B [0.50, 0.52] label [-70, -10]'
    );
  });

  it('never swaps them in the renderer JSON either', () => {
    const { text } = exportWardleyRendererJson(surface(read(CROSSED)));
    const components = (
      JSON.parse(text) as {
        components: {
          label: { name: string };
          position: { evolution: { scalar: number } };
        }[];
      }
    ).components;
    const evolutionOf = (name: string) =>
      components.find(component => component.label.name === name)?.position
        .evolution.scalar;

    // OWM writes [visibility, evolution]: the two sit apart on evolution.
    expect(evolutionOf('A')).toBeCloseTo(0.6, 3);
    expect(evolutionOf('B')).toBeCloseTo(0.522, 3);
  });

  it('names a far-moved name in the renderer JSON too', () => {
    // `corpus/svg/full.owm`, line 9: the offset takes the name off every slot.
    const { text, warnings } = exportWardleyRendererJson(
      surface(read('component Kettle [0.43, 0.35] label [-57, 4]\n'))
    );
    const names = (
      JSON.parse(text) as { components: { label: { name: string } }[] }
    ).components.map(component => component.label.name);

    expect(names).toEqual(['Kettle']);
    expect(warnings.join(' ')).not.toContain('no name');
  });
});

/**
 * A node and its name are GROUPED, by the toolbox, the shipped maps and now
 * the OWM import: that group is the stored link between them, and every
 * reader of names asks it before any geometry.
 *
 * Round-3 review of the bench fix (10/12): with only place and the file's
 * names to go on, the writers undid a user's own renames — two names swapped
 * by hand came back swapped again, each with a `label [...]` reaching across
 * the map; a chain of renames was lost; Labre's own SVG traded two names
 * offset across each other.
 */
describe('a name grouped with its node', () => {
  const SWAP =
    'component Alpha [0.50, 0.30]\ncomponent Beta [0.80, 0.70]\nAlpha->Beta\n';
  const CHAIN =
    'component Alpha [0.50, 0.30]\ncomponent Beta [0.60, 0.50]\ncomponent Gamma [0.70, 0.70]\n';
  const CROSSED =
    'component A [0.50, 0.600] label [-70, -10]\ncomponent B [0.50, 0.522] label [-70, -10]\n';

  /** Renames each label whose text is a key, all at once. */
  const renamed = (
    elements: readonly SerializedElementProps[],
    names: Record<string, string>
  ) =>
    elements.map(props =>
      props.role === WARDLEY_ROLE.label && String(props.text) in names
        ? { ...props, text: names[String(props.text)] }
        : props
    );
  const evolutionOf = (elements: readonly SerializedElementProps[]) => {
    const { components } = JSON.parse(
      exportWardleyRendererJson(surface(elements)).text
    ) as {
      components: {
        label: { name: string };
        position: { evolution: { scalar: number } };
      }[];
    };
    return (name: string) =>
      components
        .filter(component => component.label.name === name)
        .map(component => component.position.evolution.scalar);
  };

  it('keeps two names the user swapped', () => {
    const elements = renamed(read(SWAP), { Alpha: 'Beta', Beta: 'Alpha' });
    const text = write(elements);

    expect(lineOf(text, 'component Beta')).toBe('component Beta [0.50, 0.30]');
    expect(lineOf(text, 'component Alpha')).toBe(
      'component Alpha [0.80, 0.70]'
    );
    expect(text).toContain('Beta->Alpha');

    const evolution = evolutionOf(elements);
    expect(evolution('Beta')).toEqual([0.3]);
    expect(evolution('Alpha')).toEqual([0.7]);
  });

  it('keeps a chain of renames', () => {
    const elements = renamed(renamed(read(CHAIN), { Beta: 'Gamma' }), {
      Alpha: 'Beta',
    });
    const text = write(elements);

    expect(lineOf(text, 'component Beta')).toBe('component Beta [0.50, 0.30]');
    expect(text).not.toContain('label [');
    expect(text).not.toContain('Alpha');

    const evolution = evolutionOf(elements);
    expect(evolution('Beta')).toEqual([0.3]);
    expect(evolution('Gamma').sort()).toEqual([0.5, 0.7]);
    expect(evolution('Alpha')).toEqual([]);
  });

  it('never swaps two names offset across each other in Labre’s own SVG', () => {
    const elements = surface(read(CROSSED));
    const marker = (props: SerializedElementProps) => {
      const group = groupOf(elements, String(props.id));
      const [x, y, w, h] = boxOf(props).toXYWH();
      return `data-labre-id="${String(props.id)}" data-labre-type="${String(props.type)}"${
        props.role === undefined
          ? ''
          : ` data-labre-role="${String(props.role)}"`
      }${group === undefined ? '' : ` data-labre-group="${group}"`} data-labre-xywh="[${x},${y},${w},${h}]"`;
    };
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OWM_DEFAULT_MAP_WIDTH} ${OWM_DEFAULT_MAP_HEIGHT}" data-labre-svg="${BOARD_SVG_MARKER_VERSION}">
      ${elements
        .map(props => {
          if (props.type === 'group') {
            // A group paints nothing; it is marked all the same.
            const group = groupOf(elements, String(props.id));
            return `<g data-labre-id="${String(props.id)}" data-labre-type="group"${group === undefined ? '' : ` data-labre-group="${group}"`} data-labre-xywh="[0,0,0,0]"></g>`;
          }
          const [x, y] = boxOf(props).toXYWH();
          const body =
            props.type === 'text'
              ? `<text x="${x}" y="${y}">${String(props.text)}</text>`
              : `<rect x="${x}" y="${y}" width="1" height="1"/>`;
          return `<g ${marker(props)}>${body}</g>`;
        })
        .join('\n      ')}
    </svg>`;

    const back = importWardleySvg(svg).elements;
    // The node each name is grouped with, on either side of the round trip.
    const centreOf = (all: readonly SerializedElementProps[], name: string) => {
      const label = nameOf(all, name);
      const group = all.find(
        props =>
          props.type === 'group' &&
          String(label.id) in (props.children as object)
      )!;
      const node = all.find(
        props =>
          props.type === 'wardleyNode' &&
          String(props.id) in (group.children as object)
      )!;
      return boxOf(node).center;
    };

    expect(centreOf(back, 'A')[0]).toBeCloseTo(centreOf(elements, 'A')[0], 0);
    expect(centreOf(back, 'B')[0]).toBeCloseTo(centreOf(elements, 'B')[0], 0);
  });

  /**
   * Past the group, place and nothing else (round-5 review): a name's text
   * or a node's OWM id once stood in for the group, and lost a user's rename
   * whenever a second copy of the map was on the board.
   */
  describe('and one that is not', () => {
    /** The import with its groups taken out: an older map, or a user's ungroup. */
    const ungrouped = (text: string) =>
      read(text).filter(props => props.type !== 'group');

    it('still names a node by place', () => {
      expect(
        lineOf(write(ungrouped('component Kettle [0.60, 0.40]\n')), 'component')
      ).toBe('component Kettle [0.60, 0.40]');
    });

    it('keeps a rename when a second copy of the map is on the board', () => {
      // As-is and to-be, side by side; the to-be Kettle is renamed. The
      // export of one map takes every name on the canvas (`actions.ts`,
      // `wardleyExportElementsOf`), so the as-is "Kettle" is offered too.
      const MAP = 'component Kettle [0.60, 0.40]\n';
      const shift = OWM_DEFAULT_MAP_WIDTH + 400;
      const toBe = ungrouped(MAP).map(props => {
        const moved = boxOf(props);
        moved.x += shift;
        const shifted = { ...props, xywh: moved.serialize() };
        return props.text === 'Kettle'
          ? { ...shifted, text: 'Electric kettle' }
          : shifted;
      });
      const both = boardFromProps([...ungrouped(MAP), ...toBe]);
      const ofToBe = <T extends { elementBound: { x: number } }>(
        models: readonly T[]
      ) => models.filter(model => model.elementBound.x >= shift);

      const text = exportWardleyOwm({
        ...both,
        maps: ofToBe(both.maps),
        nodes: ofToBe(both.nodes),
      });
      expect(lineOf(text, 'component')).toBe(
        'component "Electric kettle" [0.60, 0.40]'
      );
    });

    it('loses a name moved far from its slot (the stated limit)', () => {
      // `matchNodeLabels`' ponytail: ungrouped, only place is read, so the
      // far name is not found and the node leaves under its file's name,
      // without the offset.
      const text = write(
        ungrouped('component Kettle [0.60, 0.40] label [-150, 60]\n')
      );
      expect(lineOf(text, 'component')).toBe('component Kettle [0.60, 0.40]');
    });
  });
});

/**
 * Guards a ReDoS: the first reader of `label [x, y]` was a regex opening on
 * `\s*`, quadratic on a line ending in a run of spaces — 100k of them took
 * seconds, a megabyte froze the tab. A file is untrusted input.
 */
describe('a hostile line', () => {
  it('reads a line with 200k spaces after its pair in linear time', () => {
    const started = performance.now();
    const elements = read(`component A [0.50, 0.50]${' '.repeat(200_000)}x\n`);
    const elapsed = performance.now() - started;

    expect(nameOf(elements, 'A')).toBeDefined();
    expect(elapsed).toBeLessThan(250);
  });

  it('reads `label [` repeated with no `]` in linear time', () => {
    const started = performance.now();
    const text = write(
      read(`component A [0.50, 0.50] ${'label ['.repeat(50_000)}\n`)
    );
    const elapsed = performance.now() - started;

    expect(lineOf(text, 'component A')).toContain('label [label [');
    expect(elapsed).toBeLessThan(250);
  });
});

describe('a map imported before the offset was drawn', () => {
  /** The same file, as the old reader stored it: the offset in the tail. */
  const legacy = () => {
    const elements = read('component Kettle [0.60, 0.40] (build)\n');
    const node = elements.find(props => props.type === 'wardleyNode')!;
    node.interchange = {
      [WARDLEY_OWM_FORMAT_ID]: {
        id: 'Kettle',
        attrs: {
          [OWM_SCOPE.self]: { [OWM_TAIL_ATTR]: ' label [12, -8] (build)' },
        },
      },
    };
    return elements;
  };

  it('gives the stored offset back once while the name sits at the default', () => {
    const line = lineOf(write(legacy()), 'component Kettle');
    expect(line).toBe('component Kettle [0.60, 0.40] label [12, -8] (build)');
    expect(labelsIn(line)).toBe(1);
  });

  it('writes the drawn offset instead once the name is moved', () => {
    const elements = legacy();
    const name = nameOf(elements, 'Kettle');
    const box = boxOf(name);
    name.xywh = `[${box.x + 18},${box.y + 18},${box.w},${box.h}]`;

    const line = lineOf(write(elements), 'component Kettle');
    expect(line).toBe('component Kettle [0.60, 0.40] label [19, 4] (build)');
    expect(labelsIn(line)).toBe(1);
  });
});

describe('wardley.overlapping-artefacts on an imported map', () => {
  /** The imported props as the rule engine reads elements. */
  const asElements = (
    elements: readonly SerializedElementProps[]
  ): GfxPrimitiveElementModel[] => {
    const centreOf = new Map<string, [number, number]>();
    for (const props of elements) {
      const id = (
        props.interchange as Record<string, ForeignInterchange> | undefined
      )?.[WARDLEY_OWM_FORMAT_ID]?.id;
      if (props.type === 'wardleyNode' && id !== undefined) {
        const box = boxOf(props);
        centreOf.set(id, [box.x + box.w / 2, box.y + box.h / 2]);
      }
    }
    return elements.flatMap((props, index) => {
      if (props.type === 'connector') {
        const from = centreOf.get((props.source as { id: string }).id);
        const to = centreOf.get((props.target as { id: string }).id);
        if (!from || !to) return [];
        const bound = new Bound(
          Math.min(from[0], to[0]),
          Math.min(from[1], to[1]),
          Math.abs(to[0] - from[0]) || 1,
          Math.abs(to[1] - from[1]) || 1
        );
        return [
          {
            ...props,
            id: `e${index}`,
            absolutePath: [from, to],
            get elementBound() {
              return bound;
            },
          } as unknown as GfxPrimitiveElementModel,
        ];
      }
      // A group has no bound of its own, and the rule reads none.
      if (props.type === 'group') return [];
      const bound = boxOf(props);
      return [
        {
          ...props,
          id: `e${index}`,
          get elementBound() {
            return bound;
          },
        } as unknown as GfxPrimitiveElementModel,
      ];
    });
  };
  const overlaps = (file: string) =>
    evaluateRules(WARDLEY_RULES, asElements(read(file))).filter(
      violation => violation.ruleId === 'wardley.overlapping-artefacts'
    );

  // A link leaving Customer down-right, shallow enough to run through the
  // name written at the default slot right of it.
  const MAP = (label: string) =>
    `component Customer [0.80, 0.30]${label}\ncomponent Data [0.70, 0.70]\nCustomer->Data\n`;

  it('flags the name at the default slot, crossed by its own link', () => {
    expect(overlaps(MAP(''))).toHaveLength(1);
  });

  it('is silent once the file moves the name above the link', () => {
    expect(overlaps(MAP(' label [5, -30]'))).toEqual([]);
  });
});
