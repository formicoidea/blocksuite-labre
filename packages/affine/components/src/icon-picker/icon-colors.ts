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
