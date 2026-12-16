/**
 * The icon picker's framework glyphs are copies of the senior-button glyphs:
 * core paints a document icon without any framework bundle, so it cannot
 * import them (`components/src/icon-picker/framework-icons.ts`).
 *
 * What it would have caught: a framework that redraws or recolours its senior
 * button while the page icon of the same name keeps the old picture, and a new
 * framework with no page icon (the map below stops compiling).
 *
 * Compared structurally: attribute order and whitespace aside, every element
 * and its paint must match. Two differences are deliberate and ignored: the
 * gradient ids (unique per painted copy in the picker), and the geometry of a
 * group (Wardley's inner `<svg>` viewport is a `<g transform>` there).
 * ponytail: a group's position is not compared; compare the transformed
 * bounding boxes in a browser-mode spec if a glyph ever drifts that way.
 */
import { findIcon } from '@labre/affine-components/icon-picker';
import { bpmnCommandIcons } from '@labre/affine-gfx-bpmn';
import { c4CommandIcons } from '@labre/affine-gfx-c4';
import { cynefinEstuarineCommandIcons } from '@labre/affine-gfx-cynefin-estuarine';
import { contextMapCommandIcons } from '@labre/affine-gfx-ddd-context-map';
import { coreDomainCommandIcons } from '@labre/affine-gfx-ddd-core-domain';
import { eventStormingCommandIcons } from '@labre/affine-gfx-ddd-event-storming';
import { edgyCommandIcons } from '@labre/affine-gfx-edgy';
import { umlCommandIcons } from '@labre/affine-gfx-uml';
import { wardleyCommandIcons } from '@labre/affine-gfx-wardley';
import type { FrameworkId } from '@labre/std';
import { describe, expect, test } from 'vitest';

import { FRAMEWORK_DESCRIPTORS } from '../frameworks.js';

const TABLES: Record<FrameworkId, typeof wardleyCommandIcons> = {
  wardley: wardleyCommandIcons,
  edgy: edgyCommandIcons,
  'cynefin-estuarine': cynefinEstuarineCommandIcons,
  bpmn: bpmnCommandIcons,
  c4: c4CommandIcons,
  'ddd-event-storming': eventStormingCommandIcons,
  'ddd-core-domain': coreDomainCommandIcons,
  'ddd-context-map': contextMapCommandIcons,
  uml: umlCommandIcons,
};

/** The stored page-icon id of each framework's glyph, as drawn. */
const PICKER_NAMES: Record<FrameworkId, string> = {
  wardley: 'FrameworkWardley',
  edgy: 'FrameworkEdgy',
  'cynefin-estuarine': 'FrameworkCynefin',
  bpmn: 'FrameworkBpmn',
  c4: 'FrameworkC4',
  'ddd-event-storming': 'FrameworkEventStorming',
  'ddd-core-domain': 'FrameworkCoreDomain',
  'ddd-context-map': 'FrameworkContextMap',
  uml: 'FrameworkUml',
};

/** A lit template's source, its nested templates spliced in. */
function markup(value: unknown): string {
  if (value && typeof value === 'object' && 'strings' in value) {
    const { strings, values } = value as {
      strings: readonly string[];
      values: readonly unknown[];
    };
    return strings
      .map((part, i) => {
        if (i >= values.length) return part;
        const bound = markup(values[i]);
        // An unquoted binding (`width=${width}`) needs its quotes back.
        return part + (part.endsWith('=') ? `"${bound}"` : bound);
      })
      .join('');
  }
  return String(value);
}

const GROUP_GEOMETRY = new Set([
  'aria-hidden',
  'height',
  'style',
  'transform',
  'viewbox',
  'width',
  'x',
  'xmlns',
  'y',
]);

function canonical(template: unknown): string {
  const host = document.createElement('div');
  host.innerHTML = markup(template);
  const root = host.querySelector('svg')!;
  const ids = new Map(
    [...root.querySelectorAll('[id]')].map((el, i) => [el.id, `id${i}`])
  );
  const walk = (el: Element): string => {
    const group = el.localName === 'svg' || el.localName === 'g';
    const tag = group && el !== root ? 'g' : el.localName;
    const attrs = [...el.attributes]
      .filter(attr => !(group && GROUP_GEOMETRY.has(attr.name.toLowerCase())))
      .map(({ name, value }) => {
        // A paint reference: matches "url(#labre-framework-icon-3)", leaves
        // "#1f6feb" alone.
        const v =
          name === 'id'
            ? ids.get(value)
            : value.replace(
                /url\(#([^)]+)\)/,
                (_, id) => `url(#${ids.get(id)})`
              );
        return `${name}="${v}"`;
      })
      .sort();
    return `<${tag} ${attrs.join(' ')}>${[...el.children].map(walk).join('')}</${tag}>`;
  };
  return walk(root);
}

describe('the picker draws each framework as its senior button does', () => {
  test.each(FRAMEWORK_DESCRIPTORS.map(d => [d.id, d] as const))(
    '%s',
    (_, descriptor) => {
      const name = PICKER_NAMES[descriptor.id];
      const icon = findIcon(name);
      expect(icon, name).toBeDefined();
      expect(findIcon(`${name}Color`), `${name}Color`).toBeDefined();

      expect(
        canonical(icon!.render({ width: '100%', height: '100%' }))
      ).toEqual(canonical(TABLES[descriptor.id][descriptor.iconKey]));
    }
  );
});
