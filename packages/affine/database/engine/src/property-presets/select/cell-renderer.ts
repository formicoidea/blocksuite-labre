import { popupTargetFromElement } from '@labre/affine-components/context-menu';
import { computed } from '@preact/signals-core';
import { html } from 'lit/static-html.js';

import {
  consumeTagDraftFromTableCellHost,
  popTagSelect,
} from '../../core/component/tags/multi-tag-select.js';
import type { SelectTag } from '../../core/index.js';
import { BaseCellRenderer } from '../../core/property/index.js';
import { createFromBaseCellRenderer } from '../../core/property/renderer.js';
import { createIcon } from '../../core/utils/uni-icon.js';
import { selectStyle } from './cell-renderer-css.js';
import {
  type SelectPropertyData,
  selectPropertyModelConfig,
} from './define.js';
import { selectMenu } from './menu.js';

export class SelectCell extends BaseCellRenderer<
  string,
  string,
  SelectPropertyData
> {
  closePopup?: () => void;
  private readonly popTagSelect = () => {
    const initialDraftText = consumeTagDraftFromTableCellHost(this);
    this.closePopup = popTagSelect(popupTargetFromElement(this), {
      name: this.cell.property.name$.value,
      mode: 'single',
      options: this.options$,
      onOptionsChange:
        this.property.dataCanSet === false ? undefined : this._onOptionsChange,
      optionEdits: this.property.optionEdits,
      value: this._value$,
      onChange: v => {
        this.valueSetImmediate(v[0]);
      },
      onComplete: this._editComplete,
      minWidth: 400,
      initialDraftText,
      wording: this.wording,
      std: this.chromeStd,
    });
  };

  _editComplete = () => {
    this.selectCurrentCell(false);
  };

  _onOptionsChange = (options: SelectTag[]) => {
    // The page may have been locked while the menu was open.
    if (this.readonly) return;
    this.property.dataUpdate(data => {
      return {
        ...data,
        options,
      };
    });
  };

  options$ = computed(() => {
    return this.property.data$.value.options;
  });

  _value$ = computed(() => {
    const value = this.value;
    return value ? [value] : [];
  });

  override afterEnterEditingMode() {
    if (!this.closePopup) {
      this.popTagSelect();
    }
  }

  override beforeExitEditingMode() {
    this.closePopup?.();
    this.closePopup = undefined;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    // No exit comes with the DOM: the tag menu would outlive its cell.
    this.beforeExitEditingMode();
  }

  override render() {
    return html`
      <div class="${selectStyle}">
        <affine-multi-tag-view
          .value="${this._value$.value}"
          .options="${this.options$.value}"
        ></affine-multi-tag-view>
      </div>
    `;
  }
}

const selectMeta = selectPropertyModelConfig.createPropertyMeta({
  icon: createIcon('SingleSelectIcon'),
  cellRenderer: {
    view: createFromBaseCellRenderer(SelectCell),
  },
});

export const selectPropertyConfig: typeof selectMeta = {
  ...selectMeta,
  config: { ...selectMeta.config, menu: selectMenu },
};
