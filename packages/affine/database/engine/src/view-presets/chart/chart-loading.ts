import { css, html, nothing } from 'lit';

/**
 * The chart's wait, drawn as the Labre shell draws its own (`Spinner` and
 * `LoadingArea` of its `packages/ui`, its ADR-0057), by value since the
 * library imports no host: an 18px ring, a 2px line track and an accent head,
 * one turn in 0.7s, standing still under reduced motion, centred in the box
 * the plot fills once painted, so nothing jumps when it paints. The box is
 * there from the first frame; its content shows after the shell's
 * `LOADING_DELAY_MS` (200ms), so a read that answers sooner flashes nothing.
 */
export const chartLoadingStyles = css`
  @keyframes dv-chart-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* Visibility, not opacity: hidden content leaves the accessibility tree
     too, so the status is spoken when it shows, not before. */
  @keyframes dv-chart-reveal {
    from {
      visibility: hidden;
    }
  }

  .dv-chart-loading {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 16px;
    color: var(--affine-text-secondary-color);
    text-align: center;
    animation: dv-chart-reveal 0s linear 200ms backwards;
  }

  /* Over a canvas still waiting for ECharts: the plot's own box. */
  .dv-chart-figure > .dv-chart-loading {
    position: absolute;
    inset: 0;
    height: auto;
    pointer-events: none;
  }

  /* Keep the ring at the exact plot centre, independent of the label. */
  .dv-chart-loading-label {
    position: absolute;
    top: calc(50% + 17px);
    max-width: 100%;
  }

  .dv-chart-spinner {
    box-sizing: border-box;
    flex: none;
    width: 18px;
    height: 18px;
    border: 2px solid var(--affine-border-color);
    border-top-color: var(--affine-primary-color);
    border-radius: 50%;
    animation: dv-chart-spin 0.7s linear infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .dv-chart-spinner {
      animation: none;
    }
  }
`;

const spinner = html`<span class="dv-chart-spinner" aria-hidden="true"></span>`;

/**
 * The rows are still being read: the spinner and its label, as the shell's
 * `LoadingArea`, in the footprint of the chart `type` will draw; a
 * number's footprint also depends on its description and its gestures
 * (`number-display.ts`).
 */
export function chartLoadingState(
  label: string,
  type: string | undefined,
  number: { described?: boolean; editable?: boolean } = {}
) {
  return html`<div
    class="dv-chart-loading"
    role="status"
    aria-busy="true"
    data-testid="dv-chart-state"
    data-state="loading"
    data-type="${type ?? nothing}"
    ?data-described="${number.described}"
    ?data-editable="${number.editable}"
  >
    ${spinner}<span class="dv-chart-loading-label">${label}</span>
  </div>`;
}

/**
 * ECharts is still being fetched: the spinner alone, decorative, since the
 * canvas it covers carries `aria-busy` and its own name.
 */
export function chartLoadingOverlay() {
  return html`<div
    class="dv-chart-loading"
    aria-hidden="true"
    data-testid="dv-chart-engine-loading"
  >
    ${spinner}
  </div>`;
}
