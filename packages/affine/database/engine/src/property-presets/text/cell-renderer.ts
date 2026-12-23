import { PageIcon } from '@blocksuite/icons/lit';
import { renderAffineIcon } from '@labre/affine-components/icon-picker';
import { styleMap } from '@labre/global/lit';
import { html, nothing } from 'lit';
import { query } from 'lit/decorators.js';

import { BaseCellRenderer } from '../../core/property/index.js';
import { createFromBaseCellRenderer } from '../../core/property/renderer.js';
import { consumeTypingDraft } from '../../core/property/typing-draft.js';
import { createIcon } from '../../core/utils/uni-icon.js';
import { DATA_VIEW_CHANGE_ROW_ICON } from '../../translations.js';
import { TypingCommit } from '../typing-commit.js';
import {
  rowIconStyle,
  textInputStyle,
  textStyle,
  textValueStyle,
} from './cell-renderer-css.js';
import { textPropertyModelConfig } from './define.js';

/**
 * The plain-text cell (a hosted source's text and title columns, the title
 * band's text). Besides the exit and the teardown every cell commits on
 * (ADR 0066), what is typed is committed while typing (after a pause) and
 * when the input loses the focus: leaving by a path no view reports, a click
 * outside the editor, lost the edit (recette 3, P3-5,
 * `text-cell-commit.unit.spec.ts`). Escape commits too: what was typed is
 * kept, as in the table before.
 */
export class TextCell extends BaseCellRenderer<string, string> {
  @query('input')
  private accessor _inputEle!: HTMLInputElement;

  private readonly _typing = new TypingCommit(() => {
    // Gone from the DOM, it committed as it left.
    if (this.isConnected) this.commitEdit();
  });

  private readonly _keydown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.isComposing) {
      // Resetting the input here as well made the exit write the old value
      // back over the new one (standalone-cell.unit.spec.ts).
      setTimeout(() => {
        this.selectCurrentCell(false);
      });
    }
  };

  protected override editedValue() {
    const input = this._inputEle;
    if (!input) return undefined;
    const opened = this.openedValue;
    return { value: input.value === `${opened ?? ''}` ? opened : input.value };
  }

  focusEnd = () => {
    if (!this._inputEle) return;

    const end = this._inputEle.value.length;
    this._inputEle.focus();
    this._inputEle.setSelectionRange(end, end);
  };

  override afterEnterEditingMode() {
    // The keys typed on the selected cell while this input mounted replace
    // the value, as a first key always has, and commit as typing does
    // (#762). Without an input, the table writes the draft itself.
    const input = this._inputEle;
    const draft = input ? consumeTypingDraft(this) : undefined;
    if (input && draft !== undefined) {
      input.value = draft;
      this._typing.schedule();
    }
    this.focusEnd();
  }

  private _rowIcon() {
    if (this.type !== 'title') return nothing;
    const source = this.view.manager?.dataSource;
    if (!source?.rowIconOf) return nothing;
    const { rowId } = this.cell;
    const icon = source.rowIconOf(rowId);
    const glyph =
      icon?.type === 'emoji'
        ? icon.unicode
        : icon
          ? renderAffineIcon(icon.name)
          : nothing;
    const content = glyph && glyph !== nothing ? glyph : PageIcon({});
    const tint = styleMap({
      color:
        icon?.type === 'affine-icon' &&
        glyph !== nothing &&
        CSS.supports('color', icon.color)
          ? icon.color
          : undefined,
    });
    const editable = () =>
      source.changeRowIcon &&
      !this.readonly &&
      (source.canChangeRowIcon?.(rowId) ?? true);
    if (!editable()) {
      return html`<span
        aria-hidden="true"
        class="${rowIconStyle}"
        style="${tint}"
        >${content}</span
      >`;
    }
    const stop = (event: Event) => event.stopPropagation();
    const change = (event: MouseEvent) => {
      stop(event);
      if (editable())
        source.changeRowIcon?.(rowId, event.currentTarget as HTMLElement);
    };
    return html`<button
      type="button"
      class="${rowIconStyle}"
      style="${tint}"
      aria-label="${this.wording(DATA_VIEW_CHANGE_ROW_ICON)}"
      @pointerdown=${stop}
      @mousedown=${stop}
      @dblclick=${stop}
      @keydown=${stop}
      @keyup=${stop}
      @click=${change}
    >
      ${content}
    </button>`;
  }

  override render() {
    if (this.isEditing$.value) {
      return html`<input
        .value="${this.openedValue ?? ''}"
        @keydown="${this._keydown}"
        @input="${() => this._typing.schedule()}"
        @blur="${() => this.commitEdit()}"
        class="${textInputStyle}"
      />`;
    }
    return html`<div class="${textStyle}">
      ${this._rowIcon()}
      <span class="${textValueStyle}">${this.value ?? ''}</span>
    </div>`;
  }
}

export const textPropertyConfig = textPropertyModelConfig.createPropertyMeta({
  icon: createIcon('TextIcon'),

  cellRenderer: {
    view: createFromBaseCellRenderer(TextCell),
  },
});
