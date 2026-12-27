import { popMenu } from '@labre/affine-components/context-menu';
import { css, html, nothing } from 'lit';
import { classMap } from 'lit/directives/class-map.js';
import { styleMap } from '@labre/global/lit';

import {
  activateOnEnterOrSpace,
  keyboardOpener,
  popupTargetReturningFocus,
} from '../../../widget-presets/tools/keyboard.js';
import {
  changedOption,
  groupChoices,
} from '../../component/tags/option-group.js';
import { TAG_UNTITLED } from '../../../translations.js';
import { selectOptionColorGrid } from '../../component/tags/color-menu.js';
import { getColorByColor } from '../../component/tags/colors.js';
import { optionRename } from '../../component/tags/option-rename.js';
import { tagLabel } from '../../component/tags/tag-label.js';
import type { SelectTag } from '../../logical/index.js';
import { wordingOf } from '../../utils/wording.js';
import { tagsOf } from '../rules.js';
import { BaseGroup } from './base.js';

export class SelectGroupView extends BaseGroup<
  string,
  {
    options: SelectTag[];
  }
> {
  static override styles = css`
    data-view-group-title-select-view {
      overflow: hidden;
    }

    .data-view-group-title-select-view {
      width: 100%;
      cursor: pointer;
    }

    .data-view-group-title-select-view:focus-visible {
      outline: 2px solid var(--affine-focus-ring-color, var(--affine-primary-color));
      outline-offset: -2px;
    }

    .data-view-group-title-select-view.readonly {
      cursor: inherit;
    }

    .tag {
      /* Never a zero-height strip: the title is what a rename clicks (#657). */
      box-sizing: border-box;
      min-height: 20px;
      padding: 0 8px;
      border-radius: 4px;
      font-size: var(--data-view-cell-text-size);
      line-height: var(--data-view-cell-text-line-height);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `;

  private readonly _click = (e: MouseEvent) => {
    if (this.readonly || !this.storedTag) {
      return;
    }
    e.stopPropagation();
    const rename = optionRename({
      name: this.tag?.value ?? '',
      placeholder: wordingOf(this.std)(TAG_UNTITLED),
      write: value => {
        this.updateTag({ value });
      },
    });
    popMenu(
      popupTargetReturningFocus(
        e.currentTarget as HTMLElement,
        keyboardOpener(e)
      ),
      {
        options: {
          items: [
            rename,
            ...(this.group.property.type$?.value === 'select'
              ? [
                  groupChoices(
                    this.storedTag.group,
                    wordingOf(this.std),
                    group => this.updateTag({ group })
                  ),
                ]
              : []),
            ...selectOptionColorGrid({
              current: this.tag?.color,
              say: wordingOf(this.std),
              std: this.std,
              select: color => {
                this.updateTag({ color });
              },
            }),
          ],
        },
      }
    );
  };

  /**
   * The tags the column's type offers: a select's stored options, or a
   * relation's options computed from its target's rows (ADR 0062), which no
   * `data.options` holds. Reading the stored options alone titled every
   * relation group "Ungrouped".
   */
  private get typeTags(): SelectTag[] | undefined {
    return tagsOf(this.type);
  }

  /** A tag the column stores, so a rename or a colour can be written. */
  private get storedTag() {
    return this.data.options?.find(v => v.id === this.value);
  }

  get tag() {
    return this.typeTags?.find(v => v.id === this.value) ?? this.storedTag;
  }

  protected override render(): unknown {
    const tag = this.tag;
    if (!tag) {
      return html` <div
        style="font-size: 14px;color: var(--affine-text-primary-color);line-height: 22px;"
      >
        ${this.ungrouped}
      </div>`;
    }
    const style = styleMap({
      backgroundColor: getColorByColor(tag.color),
    });
    const classList = classMap({
      'data-view-group-title-select-view': true,
      readonly: this.readonly || !this.storedTag,
    });
    const editable = !this.readonly && !!this.storedTag;
    return html` <div @click="${this._click}" class="${classList}"
      role=${editable ? 'button' : nothing}
      tabindex=${editable ? '0' : nothing}
      aria-haspopup=${editable ? 'menu' : nothing}
      @keydown=${editable ? activateOnEnterOrSpace : nothing}>
      <div class="tag" style="${style}">
        ${tagLabel(tag.value, wordingOf(this.std))}
      </div>
    </div>`;
  }

  updateTag(tag: Partial<SelectTag>) {
    // The page may have been locked, or the option deleted, while the menu was
    // open. The view's own signal: a title taken off the board keeps its
    // `readonly` of then.
    if (this.group.manager.view.readonly$.peek() || !this.storedTag) return;
    this.updateData?.({
      ...this.data,
      options: this.data.options.map(v => {
        if (v.id === this.value) {
          return changedOption(v, tag);
        }
        return v;
      }),
    });
  }
}
