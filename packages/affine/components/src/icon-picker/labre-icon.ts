import { html } from 'lit';

import type { IconFactory } from './icon-data.js';

// The Labre favicon. Each instance needs its own paint servers: the branded
// fish and several different tints may share one document or shadow root.
let sequence = 0;
const body =
  'M29.8 16.2C28.6 13 25 11.6 20.5 11.6C15.5 11.6 11.5 13.6 8.6 14.5V17.5C11.5 18.4 15.5 20.4 20.5 20.4C25 20.4 28.6 19.2 29.8 16.2Z';

export const labreIcon =
  (tinted: boolean): IconFactory =>
  ({ width = '1em', height = '1em', style = '' } = {}) => {
    const id = `labre-fish-${++sequence}`;
    const blue = tinted ? 'currentColor' : 'var(--labre-fish-blue, #2f7de1)';
    const fins = tinted
      ? 'color-mix(in srgb, currentColor 85%, black)'
      : 'var(--labre-fish-fin, #2563c4)';
    const belly = tinted
      ? 'color-mix(in srgb, currentColor 50%, var(--labre-fish-white, #eef1ea))'
      : 'var(--labre-fish-belly, #8fb8ee)';
    return html`<svg
      viewBox="0 0 32 32"
      width=${width}
      height=${height}
      style=${style}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="${id}-back"
          x1="8"
          y1="0"
          x2="29"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.38" stop-color=${blue} />
          <stop offset="0.56" stop-color="var(--labre-fish-white, #eef1ea)" />
          <stop offset="0.72" stop-color="var(--labre-fish-yellow, #f5d547)" />
        </linearGradient>
        <linearGradient
          id="${id}-belly"
          x1="8"
          y1="0"
          x2="29"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0.05" stop-color=${belly} />
          <stop offset="0.4" stop-color="var(--labre-fish-white, #eef1ea)" />
          <stop offset="0.75" stop-color="var(--labre-fish-white, #eef1ea)" />
          <stop offset="0.95" stop-color="var(--labre-fish-sand, #f4e7a6)" />
        </linearGradient>
        <clipPath id="${id}-body"><path d=${body} /></clipPath>
      </defs>
      <g transform="translate(16 16) scale(1.08) translate(-16 -16)">
        <g transform="translate(0 16) scale(1 1.25) translate(0 -16)">
          <path
            fill=${fins}
            d="M21.5 11.7C17.5 10.7 13 10.8 10.2 11.4C9.3 12.1 8.8 13.2 8.7 14.6C13 13.4 17 12 21.5 11.7ZM19 20.3C15.5 21.3 12.5 21.2 10.2 20.6C9.3 19.9 8.8 18.8 8.7 17.4C12 18.4 15.5 20 19 20.3Z"
          />
          <path
            fill=${blue}
            d="M9.6 14.4L3.2 11Q2 13.5 2.7 16Q2 18.5 3.2 21L9.6 17.6Z"
          />
          <path
            fill="var(--labre-fish-black, #111114)"
            d="M9.6 14.9L2.6 14.3Q2.4 16 2.6 17.7L9.6 17.1Z"
          />
          <path d=${body} fill="url(#${id}-back)" />
          <g clip-path="url(#${id}-body)">
            <path
              fill="url(#${id}-belly)"
              d="M8 16.9L13 17.4L21 17L27 16.3L30 16.6V21H8Z"
            />
            <path
              fill="var(--labre-fish-black, #111114)"
              d="M8 14.6L13 14.4L20 14.1L26 14.3L30 15.4V16.7L26.5 16.3L20 17L13 17.6H8Z"
            />
          </g>
        </g>
        <circle cx="25.9" cy="15.1" r="1.45" fill="var(--labre-fish-yellow, #f5d547)" />
        <circle cx="26.1" cy="15.1" r="0.6" fill="var(--labre-fish-black, #111114)" />
      </g>
    </svg>`;
  };
