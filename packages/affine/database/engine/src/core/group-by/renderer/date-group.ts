import { formatLocale } from '@labre/affine-shared/services';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import { ShadowlessElement } from '@labre/std';
import { css, html } from 'lit';
import { property } from 'lit/decorators.js';

import type { Group } from '../trait.js';
import { stdAround, wordingOf } from '../../utils/wording.js';
import { dateGroupLabel } from '../rules.js';

export class DateGroupView extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    .dv-date-group {
      border-radius: 8px;
      padding: 4px 8px;
      width: max-content;
      cursor: default;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .dv-date-group:hover {
      background-color: var(--affine-hover-color);
    }
    .counter {
      flex-shrink: 0;
      min-width: 22px;
      height: 22px;
      border-radius: 4px;
      background: var(--affine-background-secondary-color);
      color: var(--affine-text-secondary-color);
      font-size: var(--data-view-cell-text-size);
      display: flex;
      align-items: center;
      justify-content: center;
    }
  `;

  @property({ attribute: false })
  accessor group!: Group;

  protected override render() {
    const std = stdAround(this);
    const wording = wordingOf(std);
    // Read for its signal: a date group renames itself when the day turns.
    this.group.name$.value;
    const displayName = dateGroupLabel(
      this.group.nameIn(wording, std && formatLocale(std)),
      this.group.value,
      this.group.property.name$.value,
      wording
    );
    return html`<div class="dv-date-group">
      <span>${displayName}</span>
    </div>`;
  }
}
