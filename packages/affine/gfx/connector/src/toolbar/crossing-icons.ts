import { html } from 'lit';

/**
 * The three icons of the connector "Crossings" menu (ADR 0060): a horizontal
 * line meeting a vertical one flat, hopping over it, or broken across it.
 *
 * Hand-authored because `@blocksuite/icons` has no line-jump set. Same
 * `0 0 24 24` box and `1em` size as `hollow-endpoint-icons.ts`, so they line
 * up with the shipped icons of the neighbouring menus.
 */

const ICON_STYLE = 'user-select:none;flex-shrink:0;';

const VERTICAL = html`<path
  d="M12 4V20"
  stroke="currentColor"
  stroke-width="1.5"
  stroke-linecap="round"
/>`;

const crossingIcon = (horizontal: string) => html`
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    width="1em"
    height="1em"
    fill="none"
    style=${ICON_STYLE}
  >
    ${VERTICAL}
    <path
      d=${horizontal}
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
`;

/** The two lines simply cross: today's drawing. */
export const CrossingFlatIcon = () => crossingIcon('M3 12H21');

/** The horizontal line hops over the vertical one in a half circle. */
export const CrossingBumpIcon = () =>
  crossingIcon('M3 12H8.5A3.5 3.5 0 0 1 15.5 12H21');

/** The horizontal line stops on either side of the vertical one. */
export const CrossingGapIcon = () => crossingIcon('M3 12H8.5M15.5 12H21');
