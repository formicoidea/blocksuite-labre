import * as allIcons from '@blocksuite/icons/lit';
import { nothing, type TemplateResult } from 'lit';

import { chartPickerIcons } from './chart-icons.js';
import { frameworkIcons } from './framework-icons.js';
import { labreIcon } from './labre-icon.js';

export type IconFactory = (options?: {
  width?: string;
  height?: string;
  style?: string;
}) => TemplateResult<1>;

export interface PickerIcon {
  /** The icon name without its `Icon` suffix, e.g. `AddTag`. */
  name: string;
  /** Lower-cased tokens the filter matches against. */
  keywords: string[];
  render: IconFactory;
}

const isIconFactory = (value: unknown): value is IconFactory =>
  typeof value === 'function';

/**
 * Upstream ships a curated `Emoji Panel` list inside a newer
 * `@blocksuite/icons` release, keyed by hand-written keywords. We keep the
 * version we already depend on and derive both the list and its keywords from
 * the module's exports, excluding the previous brand. Each name is
 * split on camel-case boundaries so that `AddTag` answers to `add` and `tag`.
 */
const toKeywords = (name: string) => {
  const tokens = new Set<string>([name.toLowerCase()]);
  for (const word of name.split(/(?=[A-Z0-9])/)) {
    const token = word.trim().toLowerCase();
    if (token) tokens.add(token);
  }
  return [...tokens];
};

// Stable identifiers stored in documents, independent of the UI language.
const iconIds = {
  legacy: 'AfFiNe',
  brand: 'Labre',
  tinted: 'LabreColor',
} as const;

/**
 * Still painted for the documents that hold them, no longer offered: the
 * former brand, and the AFFiNE logo variants the PO struck from the list
 * (2026-12-15: the plain triangles and the three on a square; the two
 * sketched triangles and the plain blue square stay).
 */
const RETIRED = new Set([
  iconIds.legacy,
  'Logo2',
  'Logo2Duotone',
  'Logo3',
  'Logo3Duotone',
  'Logo4Duotone',
]);

/**
 * The glyphs a Labre host draws for a page and a base with no icon of their
 * own, first in the list so that "back to the default look, in a colour" is
 * one click. Their ids are the plain `@blocksuite/icons` names they always had.
 */
const DEFAULT_GLYPHS: Readonly<Record<string, string[]>> = {
  Page: ['page', 'document', 'doc'],
  Table: ['table', 'base', 'database'],
};

const iconsByExport = allIcons as Record<string, unknown>;

let cachedIcons: PickerIcon[] | null = null;

export const getIcons = (): PickerIcon[] => {
  if (cachedIcons) return cachedIcons;

  const charts = chartPickerIcons();
  const chartNames = new Set(charts.map(icon => icon.name));
  const icons: PickerIcon[] = [];
  for (const [exportName, value] of Object.entries(allIcons)) {
    if (!exportName.endsWith('Icon') || !isIconFactory(value)) continue;

    const name = exportName.slice(0, -'Icon'.length);
    if (
      !name ||
      RETIRED.has(name) ||
      chartNames.has(name) ||
      name in DEFAULT_GLYPHS
    )
      continue;

    icons.push({ name, keywords: toKeywords(name), render: value });
  }

  const defaults = Object.entries(DEFAULT_GLYPHS).flatMap(([name, words]) => {
    const render = iconsByExport[`${name}Icon`];
    return isIconFactory(render) ? [{ name, keywords: words, render }] : [];
  });

  cachedIcons = [
    {
      name: iconIds.brand,
      keywords: ['labre', 'fish', 'poisson', 'logo'],
      render: labreIcon(false),
    },
    {
      name: iconIds.tinted,
      keywords: ['labrecolor', 'color', 'couleur', 'fish', 'poisson', 'logo'],
      render: labreIcon(true),
    },
    ...defaults,
    ...frameworkIcons(),
    ...charts,
    ...icons.sort((a, b) => a.name.localeCompare(b.name)),
  ];
  return cachedIcons;
};

export const findIcon = (name: string): PickerIcon | undefined => {
  const offered = getIcons().find(icon => icon.name === name);
  if (offered || !RETIRED.has(name)) return offered;
  const render = iconsByExport[`${name}Icon`];
  return isIconFactory(render) ? { name, keywords: [], render } : undefined;
};

/**
 * Renders a picked icon by name. Unknown names render nothing rather than
 * throwing, so a document holding an icon this build no longer knows about
 * still paints.
 */
export const renderAffineIcon = (
  name: string,
  options?: { width?: string; height?: string; style?: string }
): TemplateResult<1> | typeof nothing => {
  const icon = findIcon(name);
  if (!icon) return nothing;
  return icon.render(options);
};

export const filterIcons = (
  icons: PickerIcon[],
  keyword: string
): PickerIcon[] => {
  // Keywords are indexed without accents. Match the French chart labels
  // whether pasted from the menu or entered on a keyboard without accents.
  const needle = keyword
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
  if (!needle) return icons;

  return icons.filter(icon =>
    icon.keywords.some(candidate => candidate.includes(needle))
  );
};

/**
 * The nine tints upstream offers for a picked icon, then `slate`: the grey a
 * Labre host draws its default page and base glyphs in (the document title's
 * secondary text colour). A host that validates a stored colour against this
 * list must accept the value verbatim.
 */
export const ICON_COLORS: ReadonlyArray<{ name: string; value: string }> = [
  { name: 'red', value: 'var(--affine-v2-block-callout-icon-red, #c83030)' },
  {
    name: 'orange',
    value: 'var(--affine-v2-block-callout-icon-orange, #ffae63)',
  },
  {
    name: 'yellow',
    value: 'var(--affine-v2-block-callout-icon-yellow, #fde047)',
  },
  {
    name: 'green',
    value: 'var(--affine-v2-block-callout-icon-green, #22bf07)',
  },
  { name: 'teal', value: 'var(--affine-v2-block-callout-icon-teal, #448e86)' },
  { name: 'blue', value: 'var(--affine-v2-block-callout-icon-blue, #53b2ef)' },
  {
    name: 'purple',
    value: 'var(--affine-v2-block-callout-icon-purple, #7c3aed)',
  },
  {
    name: 'magenta',
    value: 'var(--affine-v2-block-callout-icon-magenta, #cc4187)',
  },
  { name: 'grey', value: 'var(--affine-v2-block-callout-icon-grey, #cdcdcd)' },
  { name: 'slate', value: 'var(--affine-text-secondary-color, #475569)' },
];

export const DEFAULT_ICON_COLOR = ICON_COLORS[5].value;
