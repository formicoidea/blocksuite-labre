import { IS_MOBILE } from '@labre/global/env';
import { type BlockStdScope, stdContext } from '@labre/std';
import { consume } from '@lit/context';
import { css, html, nothing } from 'lit';

import { wordingOf } from '../../core/utils/wording.js';
import { WidgetBase } from '../../core/widget/widget-base.js';
import {
  activateOnEnterOrSpace,
  keyboardOpener,
  popupTargetReturningFocus,
} from '../../widget-presets/tools/keyboard.js';
import { popChartConfig } from './chart-config.js';
import { chartIcon } from './chart-icons.js';
import { ChartViewUILogic } from './chart-view.js';
import { CHART_CONFIGURE } from './translations.js';

const styles = css`
  .chart-configure {
    font-weight: 500;
  }

  /* A finger needs 44px: the host's touch-target floor (P7). */
  @media (pointer: coarse) {
    .chart-configure {
      min-width: 44px;
      min-height: 44px;
    }
  }
`;

/**
 * The chart's configuration in the view toolbar, where a table has "New"
 * (PO, recette 2026-12-16): a chart adds no row, it is configured. Drawn for
 * a chart view only, never in a read-only one, as "New" and the view
 * settings.
 */
export class DataViewHeaderToolsChart extends WidgetBase {
  static override styles = styles;

  /** Absent outside an editor host: the wordings read English. */
  @consume({ context: stdContext })
  accessor std!: BlockStdScope;

  private readonly onOpen = (event: MouseEvent) => {
    const logic = this.dataViewLogic;
    if (!(logic instanceof ChartViewUILogic)) return;
    popChartConfig(
      popupTargetReturningFocus(
        event.currentTarget as HTMLElement,
        keyboardOpener(event)
      ),
      logic,
      wordingOf(this.std)
    );
  };

  override render() {
    if (
      !(this.dataViewLogic instanceof ChartViewUILogic) ||
      this.view.readonly$.value
    ) {
      return nothing;
    }
    const label = wordingOf(this.std)(CHART_CONFIGURE);
    return html`<data-view-component-button
      class="affine-database-toolbar-item chart-configure"
      data-testid="dv-tools-chart-config"
      role="button"
      tabindex="0"
      aria-haspopup="menu"
      aria-label="${label}"
      @keydown="${activateOnEnterOrSpace}"
      .onClick="${this.onOpen}"
      .icon="${chartIcon(this.dataViewLogic.view.settings$.value)}"
      .text="${IS_MOBILE ? undefined : html`<span>${label}</span>`}"
    ></data-view-component-button>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'data-view-header-tools-chart': DataViewHeaderToolsChart;
  }
}
