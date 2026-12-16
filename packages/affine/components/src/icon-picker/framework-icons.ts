import { NOTATION_NEUTRALS as N } from '@labre/affine-shared/consts';
import { html, svg, type TemplateResult } from 'lit';

import type { IconFactory } from './icon-data.js';

/**
 * The senior-button glyph of every canvas framework, offered as a page icon
 * twice: as drawn on the toolbar, and tinted with the colour picked in the
 * picker (the `…Color` id, as `LabreColor` is for the fish).
 *
 * A COPY, held by `framework-glyph-parity.unit.spec.ts` in `@labre/affine`:
 * a document icon must paint in a host that loaded no framework bundle, and
 * core may not import one (no dependency between bundles). Two deliberate
 * differences from the toolbar's markup, both because the icon is drawn in a
 * host's own DOM, many times over: the gradient id is unique per instance (a
 * shared id resolves to the first copy in the document, hidden or tinted
 * differently), and Wardley's inner viewport is a `<g>` rather than a nested
 * `<svg>` (a host rule such as `.row svg { width: 16px }` resizes it).
 *
 * The ids are stored in documents: never rename one.
 */
type Palette = Record<string, string>;

interface FrameworkGlyph {
  id: string;
  keywords: string[];
  original: Palette;
  tinted: Palette;
  draw: (p: Palette, uid: string) => TemplateResult<2>;
}

const tone = (percent: number) =>
  `color-mix(in srgb, currentColor ${percent}%, white)`;
const ink = 'currentColor';
// The tinted scale, lightest first; each glyph spends its originals' order on it.
const PAPER = tone(12);
const WASH = tone(30);
const SOFT = tone(45);
const MID = tone(60);
const STRONG = tone(75);
const DEEP = tone(88);

let sequence = 0;

const FRAMEWORK_GLYPHS: FrameworkGlyph[] = [
  {
    id: 'FrameworkWardley',
    keywords: ['wardley', 'map'],
    original: {
      evoStart: '#ffffff',
      evoEnd: '#fdf3e3',
      grid: '#c3cad4',
      axis: '#95948f',
      link: '#aab4c0',
      a: '#1f6feb',
      b: '#16a394',
      c: '#e2a32b',
      d: '#d6455d',
    },
    tinted: {
      evoStart: '#ffffff',
      evoEnd: PAPER,
      grid: WASH,
      axis: MID,
      link: SOFT,
      a: ink,
      b: STRONG,
      c: MID,
      d: DEEP,
    },
    draw: (p, uid) => svg`
      <defs>
        <linearGradient id=${uid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color=${p.evoStart} stop-opacity="0" />
          <stop offset="1" stop-color=${p.evoEnd} />
        </linearGradient>
      </defs>
      <g transform="translate(3 3) scale(1.7142857) translate(-6 -6)">
        <rect x="6" y="6" width="28" height="28" rx="1" fill="url(#${uid})" />
        <line x1="17" y1="12" x2="17" y2="30" stroke=${p.grid} stroke-width="0.8" stroke-dasharray="1.6 1.6" />
        <line x1="25" y1="12" x2="25" y2="30" stroke=${p.grid} stroke-width="0.8" stroke-dasharray="1.6 1.6" />
        <path d="M10 12 V30 H28" fill="none" stroke=${p.axis} stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
        <path d="M10 6.5 L7 12 L13 12 Z" fill=${p.axis} />
        <path d="M33.5 30 L28 27 L28 33 Z" fill=${p.axis} />
        <path d="M14 14 L20.5 19 L27 16.5 M20.5 19 L24 26" stroke=${p.link} stroke-width="1.1" fill="none" stroke-linecap="round" />
        <circle cx="14" cy="14" r="2.6" fill=${p.a} />
        <circle cx="20.5" cy="19" r="2.6" fill=${p.b} />
        <circle cx="27" cy="16.5" r="2.6" fill=${p.c} />
        <circle cx="24" cy="26" r="2.6" fill=${p.d} />
      </g>
    `,
  },
  {
    id: 'FrameworkEdgy',
    keywords: ['edgy', 'facets', 'enterprise'],
    original: { a: '#00ea4e', b: '#034cee', c: '#ff0056' },
    tinted: { a: SOFT, b: STRONG, c: ink },
    draw: p => svg`
      <g opacity="0.95">
        <circle cx="22" cy="24" r="13" fill=${p.a} />
        <circle cx="34" cy="24" r="13" fill=${p.b} />
        <circle cx="28" cy="34" r="13" fill=${p.c} />
      </g>
    `,
  },
  {
    id: 'FrameworkCynefin',
    keywords: ['cynefin', 'estuarine', 'complexity'],
    original: { ink: '#3f444a' },
    tinted: { ink },
    draw: p => svg`
      <g stroke=${p.ink} stroke-width="3" stroke-linecap="round">
        <path d="M30 8 C28 18 33 24 26 30 C20 35 14 33 9 33" />
        <path d="M26 30 C28 40 28 46 28 50" />
        <path d="M34 22 C40 23 46 24 50 25" stroke-dasharray="3 3" />
      </g>
      <g stroke=${p.ink} stroke-width="1.4">
        <path d="M22 33 l-2 4M24 38 l-2 5M26 43 l-2 5" />
      </g>
    `,
  },
  {
    id: 'FrameworkBpmn',
    keywords: ['bpmn', 'process', 'pool'],
    original: {
      card: N.cardFill,
      frame: N.frameInk,
      band: '#43a06b',
      node: N.cardFill,
      stroke: N.ink,
    },
    tinted: {
      card: PAPER,
      frame: MID,
      band: ink,
      node: 'white',
      stroke: ink,
    },
    draw: p => svg`
      <rect x="4" y="13" width="48" height="30" rx="3" fill=${p.card} stroke=${p.frame} stroke-width="2.2" />
      <path d="M6 14 h5 v28 h-5 z" fill=${p.band} />
      <line x1="11" y1="13" x2="11" y2="43" stroke=${p.frame} stroke-width="1.8" />
      <rect x="20" y="20" width="24" height="16" rx="3.5" fill=${p.node} stroke=${p.stroke} stroke-width="2.2" />
    `,
  },
  {
    id: 'FrameworkEventStorming',
    keywords: ['ddd', 'event', 'storming', 'sticky'],
    original: { a: '#F5963B', b: '#5BA3DB', c: '#FFD84D' },
    tinted: { a: STRONG, b: ink, c: SOFT },
    draw: p => svg`
      <rect x="10" y="14" width="22" height="22" rx="2" transform="rotate(-6 21 25)" fill=${p.a} />
      <rect x="24" y="18" width="22" height="22" rx="2" transform="rotate(5 35 29)" fill=${p.b} />
      <rect x="17" y="26" width="22" height="22" rx="2" transform="rotate(-3 28 37)" fill=${p.c} />
    `,
  },
  {
    id: 'FrameworkCoreDomain',
    keywords: ['ddd', 'core', 'domain', 'chart'],
    original: {
      field: '#4d9900',
      band: '#9933ff',
      axis: N.frameInk,
      dot: '#9933ff',
    },
    tinted: { field: SOFT, band: ink, axis: ink, dot: ink },
    draw: p => svg`
      <rect x="10" y="8" width="38" height="38" fill=${p.field} fill-opacity="0.55" />
      <rect x="10" y="8" width="14" height="38" fill=${p.band} fill-opacity="0.55" />
      <path d="M10 46 V8 M10 46 H48" stroke=${p.axis} stroke-width="2.4" stroke-linecap="round" />
      <circle cx="38" cy="18" r="4" fill=${p.dot} />
    `,
  },
  {
    id: 'FrameworkContextMap',
    keywords: ['ddd', 'context', 'map', 'bounded'],
    original: { fill: '#e6f0fa', stroke: '#2f6fb0', link: N.ink },
    tinted: { fill: PAPER, stroke: ink, link: STRONG },
    draw: p => svg`
      <rect x="6" y="10" width="22" height="14" rx="7" fill=${p.fill} stroke=${p.stroke} stroke-width="1.6" />
      <rect x="28" y="32" width="22" height="14" rx="7" fill=${p.fill} stroke=${p.stroke} stroke-width="1.6" />
      <path d="M20 24 L34 32" stroke=${p.link} stroke-width="1.8" />
    `,
  },
  {
    id: 'FrameworkC4',
    keywords: ['c4', 'architecture', 'system'],
    original: {
      person: '#08427b',
      system: '#1168bd',
      part: '#438dd5',
      store: '#85bbf0',
    },
    tinted: { person: ink, system: DEEP, part: MID, store: WASH },
    draw: p => svg`
      <circle cx="13" cy="10.5" r="5" fill=${p.person} />
      <rect x="5" y="16.5" width="16" height="11" rx="5.5" fill=${p.person} />
      <path d="M12.5 28.5 L19.4 33.8" stroke=${p.person} stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round" />
      <path d="M23 36.5 L18.1 35.6 L20.7 32 Z" fill=${p.person} />
      <rect x="24" y="22" width="27" height="28" rx="4" fill=${p.system} />
      <rect x="28" y="27" width="12" height="8" rx="2" fill=${p.part} />
      <rect x="42" y="27" width="5" height="8" rx="2" fill=${p.part} />
      <rect x="28" y="39" width="19" height="7" rx="2" fill=${p.store} />
    `,
  },
  {
    id: 'FrameworkUml',
    keywords: ['uml', 'class', 'use', 'case'],
    original: { card: N.cardFill, ink: N.ink, frame: N.frameInk },
    tinted: { card: 'white', ink, frame: MID },
    draw: p => svg`
      <rect x="4" y="9" width="26" height="30" rx="1.5" fill=${p.card} stroke=${p.ink} stroke-width="2" />
      <path d="M4 19 H30 M4 29 H30" stroke=${p.ink} stroke-width="2" />
      <rect x="9" y="12.5" width="16" height="3" rx="1.5" fill=${p.ink} />
      <rect x="9" y="22.5" width="12" height="2.5" rx="1.25" fill=${p.frame} opacity="0.75" />
      <rect x="9" y="32.5" width="14" height="2.5" rx="1.25" fill=${p.frame} opacity="0.75" />
      <ellipse cx="39.5" cy="35" rx="13" ry="9" fill=${p.card} stroke=${p.frame} stroke-width="2" />
      <rect x="33" y="33.5" width="13" height="3" rx="1.5" fill=${p.frame} opacity="0.75" />
    `,
  },
];

const factory =
  (glyph: FrameworkGlyph, palette: Palette): IconFactory =>
  ({ width = '1em', height = '1em', style = '' } = {}) =>
    html`<svg
      viewBox="0 0 56 56"
      width=${width}
      height=${height}
      style=${style}
      fill="none"
      aria-hidden="true"
    >
      ${glyph.draw(palette, `labre-framework-icon-${++sequence}`)}
    </svg>`;

/** Each framework as drawn, then its tinted twin. */
export const frameworkIcons = () =>
  FRAMEWORK_GLYPHS.flatMap(glyph => [
    {
      name: glyph.id,
      keywords: ['framework', ...glyph.keywords],
      render: factory(glyph, glyph.original),
    },
    {
      name: `${glyph.id}Color`,
      keywords: ['framework', 'color', ...glyph.keywords],
      render: factory(glyph, glyph.tinted),
    },
  ]);
