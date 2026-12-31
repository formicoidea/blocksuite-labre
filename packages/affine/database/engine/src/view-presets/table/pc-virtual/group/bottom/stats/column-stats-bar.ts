import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { ShadowlessElement } from '@labre/std';
import type { ReadonlySignal } from '@preact/signals-core';
import { css, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';

import type { Group } from '../../../../../../core/group-by/trait';
import { STATS_BAR_HEIGHT } from '../../../../consts';
import {
  type FrozenColumns,
  drawnWidth,
  frozenColumn,
  frozenColumnStyle,
  frozenSurface,
} from '../../../../freeze';
import type { TableSingleView } from '../../../../table-view-manager';
import { tableStyle } from '../../../../pc/table-view-style';

const styles = css`
  affine-database-virtual-column-stats {
    height: ${STATS_BAR_HEIGHT}px;
    display: flex;
  }
`;

export class VirtualDataBaseColumnStats extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = styles;

  protected override render() {
    const cols = this.view.properties$.value;
    const frozen = this.frozen$.value;
    return html`
      ${
        this.view.readonly$.value
          ? nothing
          : html`<div
            class="${tableStyle.leftToolBarStyle} ${frozen.end ? frozenSurface : ''}"
          ></div>`
      }
      ${repeat(
        cols,
        col => col.id,
        col => {
          return html`<affine-database-virtual-column-stats-cell
            class=${frozen.lefts.has(col.id) ? frozenColumn : ''}
            style=${styleMap(frozenColumnStyle(frozen, col.id))}
            .column=${col}
            .width=${drawnWidth(frozen, col)}
            .group=${this.group}
          ></affine-database-virtual-column-stats-cell>`;
        }
      )}
    `;
  }

  @property({ attribute: false })
  accessor group: Group | undefined = undefined;

  @property({ attribute: false })
  accessor view!: TableSingleView;

  @property({ attribute: false })
  accessor frozen$!: ReadonlySignal<FrozenColumns>;
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-database-virtual-column-stats': VirtualDataBaseColumnStats;
  }
}
