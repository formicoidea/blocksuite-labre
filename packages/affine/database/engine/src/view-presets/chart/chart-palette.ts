import { ICON_COLORS } from '@labre/affine-components/icon-picker/colors';

/**
 * Grey reads as disabled and slate is the axis text colour: a series drawn
 * in either reads as chrome, not data.
 */
const SERIES_ORDER = [
  'blue',
  'green',
  'orange',
  'purple',
  'teal',
  'magenta',
  'red',
  'yellow',
];
const DEFAULT_ACCENT = 'blue';

/** The CSS colour of a stored threshold accent, red by default. */
export const thresholdColor = (accent: string | undefined) =>
  ICON_COLORS.find(color => color.name === accent)?.value ??
  'var(--affine-v2-block-callout-icon-red, #c83030)';

/**
 * The editor's icon palette as series colours, from the stored accent on:
 * the same tokens the icon picker and callouts paint, light and dark. A
 * canvas reads no CSS variable, so `resolve` turns each token into a colour.
 */
export function chartPalette(
  resolve: (cssValue: string) => string,
  accent?: string
): string[] {
  // Alternate hues so neighbouring lines remain easy to distinguish.
  const palette = SERIES_ORDER.flatMap(name =>
    ICON_COLORS.filter(color => color.name === name)
  );
  // Neutral colours are opt-in. Honour an explicit choice in the colour menu.
  const chosen = ICON_COLORS.find(color => color.name === accent);
  if (chosen && !palette.includes(chosen)) palette.unshift(chosen);
  const start = Math.max(
    0,
    palette.findIndex(color => color.name === (accent ?? DEFAULT_ACCENT))
  );
  return [...palette.slice(start), ...palette.slice(0, start)].map(color =>
    resolve(color.value)
  );
}
