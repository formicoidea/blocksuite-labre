import {
  createPopup,
  menu,
  popMenu,
  type PopupTarget,
  popupTargetFromElement,
  capToRoom,
  scrollDeltaToShow,
  scrollViewOf,
  WINDOW_PADDING,
} from '@labre/affine-components/context-menu';
import {
  type ChromeWording,
  fillPlaceholders,
  TOOLBAR_DELETE,
  type TranslationParams,
} from '@labre/affine-shared/services';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { rangeWrap } from '@labre/affine-shared/utils';
import { IS_MOBILE } from '@labre/global/env';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import {
  CloseIcon,
  DeleteIcon,
  MoreHorizontalIcon,
} from '@blocksuite/icons/lit';
import { type BlockStdScope, ShadowlessElement } from '@labre/std';
import { nanoid } from '@labre/store';
import { autoPlacement, offset, shift, size } from '@floating-ui/dom';
import { computed, type ReadonlySignal, signal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { html } from 'lit/static-html.js';

import {
  TAG_OPTION_EDIT,
  TAG_REMOVE,
  TAG_SELECT_CREATE,
  TAG_SELECT_PLACEHOLDER,
  TAG_SELECT_TIP,
  TAG_UNTITLED,
} from '../../../translations.js';
import type { SelectTag } from '../../logical/index.js';
import { consumeTypingDraft } from '../../property/typing-draft.js';
import { stopPropagation } from '../../utils/event.js';
import { dragHandler } from '../../utils/wc-dnd/dnd-context.js';
import { defaultActivators } from '../../utils/wc-dnd/sensors/index.js';
import {
  createSortContext,
  sortable,
} from '../../utils/wc-dnd/sort/sort-context.js';
import { verticalListSortingStrategy } from '../../utils/wc-dnd/sort/strategies/index.js';
import {
  changedOption,
  groupChoices,
  moveOption,
  optionHeading,
  sectionedOptions,
} from './option-group.js';
import {
  activateOnEnterOrSpace,
  keepKeysInBar,
  keyboardOpener,
  popupTargetReturningFocus,
} from '../../../widget-presets/tools/keyboard.js';
import { selectOptionColorGrid } from './color-menu.js';
import { getColorByColor, getTagColor } from './colors.js';
import { optionRename } from './option-rename.js';
import {
  mobileEditStyle,
  selectedStyle,
  selectOptionContentStyle,
  selectOptionDragHandlerStyle,
  selectOptionIconStyle,
  selectOptionNewIconStyle,
  selectOptionsContainerStyle,
  selectOptionsTipsStyle,
  selectOptionStyle,
  tagContainerStyle,
  tagDeleteIconStyle,
  tagSelectContainerStyle,
  tagSelectInputContainerStyle,
  tagSelectInputStyle,
  tagTextStyle,
} from './styles-css.js';
import { tagLabel } from './tag-label.js';

/** Append-only (a host passes these through `TitleBandProperty`). */
export type TagOptionEdits = 'all' | 'create-rename' | 'create';

type RenderOption = SelectTag & {
  heading?: string;
  isCreate: boolean;
  select: () => void;
};
export type TagManagerOptions = {
  mode?: 'single' | 'multi';
  value: ReadonlySignal<string[]>;
  onChange: (value: string[]) => void;
  options: ReadonlySignal<SelectTag[]>;
  /**
   * Absent, the options are fixed: the menu picks among them and offers no
   * "Create", no option menu and no reordering (a standalone cell whose host
   * cannot write the property's config, `standalone-cell.ts`).
   */
  onOptionsChange?: (options: SelectTag[]) => void;
  /**
   * Which edits `onOptionsChange` takes; absent, `'all'` (the table).
   * `'create-rename'`: "Create" and the option menu's name only, no delete,
   * no colour and no reordering: a host that writes an option's definition
   * one edit at a time and offers no more (the title band, ADR 0035
   * amendment of 2026-10-14). `'create'`: "Create" only, no option menu:
   * options whose id is their label, which a rename would have to rewrite
   * everywhere (issue #710).
   */
  optionEdits?: TagOptionEdits;
  onComplete?: () => void;
  initialDraftText?: string;
  /**
   * Resolves the menu's own wordings; the caller holds the editor, the
   * popup renders outside it. Absent, the English fallbacks.
   */
  wording?: (wording: ChromeWording, params?: TranslationParams) => string;
};

const englishWording = (wording: ChromeWording) => wording[1];

/**
 * The draft typed on a selected table cell, for the tag cells. Kept because
 * the engine entry exports it; the draft is now shared by every cell
 * (`consumeTypingDraft`, issue #762).
 */
export function consumeTagDraftFromTableCellHost(
  fromElement: Element
): string | undefined {
  return consumeTypingDraft(fromElement);
}

class TagManager {
  changeTag = (option: Partial<SelectTag>) => {
    if (!this.ops.options.value.some(item => item.id === option.id)) return;
    this.ops.onOptionsChange?.(
      this.ops.options.value.map(item => {
        if (item.id === option.id) {
          return changedOption(item, option);
        }
        return item;
      })
    );
  };

  color$ = signal(getTagColor());

  createOption = () => {
    const value = this.text$.value.trim();
    if (value === '' || !this.ops.onOptionsChange) return;
    const id = nanoid();
    this.ops.onOptionsChange([
      {
        id: id,
        value: value,
        color: this.color$.value,
      },
      ...this.ops.options.value,
    ]);
    this.selectTag(id);
    this.text$.value = '';
    this.color$.value = getTagColor();
    if (this.isSingleMode) {
      this.ops.onComplete?.();
    }
  };

  deleteOption = (id: string) => {
    this.ops.onOptionsChange?.(
      this.ops.options.value.filter(item => item.id !== id)
    );
  };

  filteredOptions$ = computed(() => {
    let matched = false;
    const matches: RenderOption[] = [];
    const filterText = this.text$.value.toLocaleLowerCase();
    const say = this.ops.wording ?? englishWording;
    for (const option of this.options$.value) {
      // A blank option is drawn as the fallback label: typing it finds it.
      if (
        !filterText ||
        option.value.toLocaleLowerCase().includes(filterText) ||
        tagLabel(option.value, say).toLocaleLowerCase().includes(filterText)
      ) {
        matches.push({
          ...option,
          isCreate: false,
          select: () => this.selectTag(option.id),
        });
      }
      if (option.value === this.text$.value) {
        matched = true;
      }
    }
    const options = this.isSingleMode
      ? sectionedOptions(matches, say)
      : matches;
    if (this.text$.value && !matched && this.ops.onOptionsChange) {
      options.push({
        id: 'create',
        color: this.color$.value,
        value: this.text$.value,
        isCreate: true,
        select: this.createOption,
      });
    }
    return options;
  });

  optionsMap$ = computed(() => {
    return new Map<string, SelectTag>(
      this.ops.options.value.map(v => [v.id, v])
    );
  });

  text$ = signal('');

  get isSingleMode() {
    return this.ops.mode === 'single';
  }

  get options$() {
    return this.ops.options;
  }

  get value$() {
    return this.ops.value;
  }

  constructor(private readonly ops: TagManagerOptions) {}

  deleteTag(id: string) {
    this.ops.onChange(this.value$.value.filter(item => item !== id));
  }

  isSelected(id: string) {
    return this.value$.value.includes(id);
  }

  selectTag(id: string) {
    if (!this.isSingleMode && this.isSelected(id)) {
      return;
    }
    const newValue = this.isSingleMode ? [id] : [...this.value$.value, id];
    this.ops.onChange(newValue);
    this.text$.value = '';
    if (this.isSingleMode) {
      requestAnimationFrame(() => {
        this.ops.onComplete?.();
      });
    }
  }
}

export class MultiTagSelect extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  private readonly _clickItemOption = (e: MouseEvent, id: string) => {
    e.stopPropagation();
    const option = this.options.value.find(v => v.id === id);
    if (!option || this.optionEdits === 'create') {
      return;
    }
    const rename = optionRename({
      name: option.value,
      placeholder: this.say(TAG_UNTITLED),
      write: value => {
        this.tagManager.changeTag({ id: option.id, value });
      },
    });
    const opener = keyboardOpener(e);
    const target = popupTargetReturningFocus(
      e.currentTarget as HTMLElement,
      opener
    );
    const onClose = () => {
      if (!opener) return;
      // Deleted, the option took its button and the focus with it.
      this.updateComplete
        .then(() => {
          if (!opener.isConnected) this._selectInput.value?.focus();
        })
        .catch(console.error);
    };
    if (this.optionEdits === 'create-rename') {
      popMenu(target, { options: { onClose, items: [rename] } });
      return;
    }
    popMenu(target, {
      options: {
        onClose,
        items: [
          rename,
          ...(this.mode === 'single'
            ? [
                groupChoices(
                  option.group,
                  wording => this.say(wording),
                  group => {
                    this.tagManager.changeTag({ id, group });
                    const index =
                      this.tagManager.filteredOptions$.value.findIndex(
                        o => o.id === id
                      );
                    if (index >= 0) this.setSelectedOption(index);
                  }
                ),
              ]
            : []),
          menu.action({
            name: this.say(TOOLBAR_DELETE),
            prefix: DeleteIcon(),
            class: {
              'delete-item': true,
            },
            select: () => {
              this.tagManager.deleteOption(id);
            },
          }),
          menu.group({
            name: 'color',
            items: selectOptionColorGrid({
              current: option.color,
              say: wording => this.say(wording),
              std: this.std,
              select: color => {
                this.tagManager.changeTag({ id: option.id, color });
              },
            }),
          }),
        ],
      },
    });
  };

  private readonly _onInput = (event: KeyboardEvent) => {
    this.tagManager.text$.value = (event.target as HTMLInputElement).value;
  };

  private readonly _onInputKeydown = (event: KeyboardEvent) => {
    event.stopPropagation();
    const inputValue = this.text.value.trim();
    if (event.key === 'Backspace' && inputValue === '') {
      const lastId = this.value.value[this.value.value.length - 1];
      if (lastId) {
        this.tagManager.deleteTag(lastId);
      }
    } else if (event.key === 'Enter' && !event.isComposing) {
      this.selectedTag$.value?.select();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.setSelectedOption(this.selectedIndex$.value - 1);
      this.followSelected().catch(console.error);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.setSelectedOption(this.selectedIndex$.value + 1);
      this.followSelected().catch(console.error);
    } else if (event.key === 'Escape') {
      this.onComplete();
    }
  };

  private readonly tagManager = new TagManager(this);

  private readonly selectedTag$ = computed(() => {
    return this.tagManager.filteredOptions$.value[this.selectedIndex$.value];
  });

  sortContext = createSortContext({
    activators: defaultActivators,
    container: this,
    onDragEnd: evt => {
      const over = evt.over;
      const activeId = evt.active.id;
      if (
        over &&
        over.id !== activeId &&
        this.onOptionsChange &&
        this.optionEdits === 'all'
      ) {
        const options = this.options.value;
        const next = moveOption(
          options,
          options.findIndex(v => v.id === activeId),
          options.findIndex(v => v.id === over.id),
          this.mode === 'single'
        );
        if (next) this.onOptionsChange(next);
      }
    },
    modifiers: [
      ({ transform }) => {
        return {
          ...transform,
          x: 0,
        };
      },
    ],
    items: computed(() => {
      return this.tagManager.filteredOptions$.value.map(v => v.id);
    }),
    strategy: verticalListSortingStrategy,
  });

  private get text() {
    return this.tagManager.text$;
  }

  private renderInput() {
    return html`
      <div class="${tagSelectInputContainerStyle}">
        ${this.value.value.map(id => {
          const option = this.tagManager.optionsMap$.value.get(id);
          if (!option) {
            return null;
          }
          return this.renderTag(option.value, option.color, () =>
            this.tagManager.deleteTag(id)
          );
        })}
        <input
          class="${tagSelectInputStyle}"
          ${ref(this._selectInput)}
          placeholder="${this.say(TAG_SELECT_PLACEHOLDER)}"
          .value="${this.text.value}"
          @input="${this._onInput}"
          @keydown="${this._onInputKeydown}"
          @pointerdown="${stopPropagation}"
        />
      </div>
    `;
  }

  private renderTag(name: string, color: string, onDelete?: () => void) {
    const style = styleMap({
      backgroundColor: getColorByColor(color),
    });
    const label = tagLabel(name, wording => this.say(wording));
    return html` <div class="${tagContainerStyle}" style=${style}>
      <div data-testid="tag-name" class="${tagTextStyle}">${label}</div>
      ${
        onDelete
          ? html` <div
            class="${tagDeleteIconStyle}"
            role="button"
            tabindex="0"
            aria-label="${this.say(TAG_REMOVE, { name: label })}"
            data-testid="tag-remove"
            @click="${onDelete}"
            @keydown="${activateOnEnterOrSpace}"
          >
            ${CloseIcon()}
          </div>`
          : nothing
      }
    </div>`;
  }

  private renderTags() {
    const editable = !!this.onOptionsChange;
    const reorderable = editable && this.optionEdits === 'all';
    return html`
      <div
        style="height: 0.5px;background-color: ${cssVarV2(
          'layer/insideBorder/border'
        )};margin: 4px 0;"
      ></div>
      ${
        editable
          ? html`<div class="${selectOptionsTipsStyle}">
            ${this.say(TAG_SELECT_TIP)}
          </div>`
          : nothing
      }
      <div data-testid="tag-option-list" class="${selectOptionsContainerStyle}">
        ${repeat(
          this.tagManager.filteredOptions$.value,
          select => select.id,
          (select, index) => {
            const isSelected = index === this.selectedIndex$.value;
            const mouseenter = () => {
              this.setSelectedOption(index);
            };
            const classes = classMap({
              [selectOptionStyle]: true,
              [selectedStyle]: isSelected,
            });
            const clickOption = (e: MouseEvent) => {
              e.stopPropagation();
              this._clickItemOption(e, select.id);
            };
            return html`
              ${select.heading ? optionHeading(select.heading) : nothing}
              <div
                ${
                  reorderable && !select.isCreate
                    ? sortable(select.id)
                    : nothing
                }
                class="${classes}"
                data-selected-option="${isSelected ? 'true' : 'false'}"
                @mouseenter="${mouseenter}"
                @click="${select.select}"
              >
                <div class="${selectOptionContentStyle}">
                  ${
                    select.isCreate
                      ? html` <div class="${selectOptionNewIconStyle}">
                        ${this.say(TAG_SELECT_CREATE)}
                      </div>`
                      : reorderable
                        ? html`
                          <div
                            ${dragHandler(select.id)}
                            class="${selectOptionDragHandlerStyle}"
                          ></div>
                        `
                        : nothing
                  }
                  ${this.renderTag(select.value, select.color)}
                </div>
                ${
                  editable && !select.isCreate && this.optionEdits !== 'create'
                    ? html` <div
                      class="${selectOptionIconStyle}"
                      role="button"
                      tabindex="${isSelected ? 0 : -1}"
                      aria-haspopup="menu"
                      aria-label="${this.say(TAG_OPTION_EDIT, {
                        name: tagLabel(select.value, wording =>
                          this.say(wording)
                        ),
                      })}"
                      @click="${clickOption}"
                      @keydown="${activateOnEnterOrSpace}"
                      data-testid="option-more"
                    >
                      ${MoreHorizontalIcon()}
                    </div>`
                    : null
                }
              </div>
            `;
          }
        )}
      </div>
    `;
  }

  /**
   * The option the arrows selected, scrolled wholly into the list's view
   * (capped at the window, the list scrolls: `fitOptionsToWindow`). Only
   * from the keyboard: a hovered option is already under the pointer.
   */
  private async followSelected() {
    await this.updateComplete;
    const list = this.querySelector<HTMLElement>(
      `.${selectOptionsContainerStyle}`
    );
    const selected = list?.querySelector<HTMLElement>(
      '[data-selected-option="true"]'
    );
    if (!list || !selected) return;
    list.scrollTop += scrollDeltaToShow(
      scrollViewOf(list),
      selected.getBoundingClientRect()
    );
  }

  private setSelectedOption(index: number) {
    this.selectedIndex$.value = rangeWrap(
      index,
      0,
      this.tagManager.filteredOptions$.value.length
    );
  }

  override connectedCallback() {
    super.connectedCallback();
    const draft = this.initialDraftText;
    if (draft != null && draft !== '') {
      this.tagManager.text$.value = draft;
      this.initialDraftText = undefined;
    }
  }

  protected override firstUpdated() {
    const disposables = this.disposables;
    this.classList.add(tagSelectContainerStyle);
    requestAnimationFrame(() => {
      this._selectInput.value?.focus();
    });
    // Its buttons take the focus: their keys are not the view's.
    disposables.addFromEvent(this, 'keydown', keepKeysInBar);
    disposables.addFromEvent(this, 'click', () => {
      this._selectInput.value?.focus();
    });

    disposables.addFromEvent(this._selectInput.value, 'copy', e => {
      e.stopPropagation();
    });
    disposables.addFromEvent(this._selectInput.value, 'cut', e => {
      e.stopPropagation();
    });
  }

  override render() {
    this.setSelectedOption(this.selectedIndex$.value);
    return html` ${this.renderInput()} ${this.renderTags()} `;
  }

  private readonly _selectInput = createRef<HTMLInputElement>();

  @property()
  accessor mode: 'multi' | 'single' = 'multi';

  @property({ attribute: false })
  accessor onChange!: (value: string[]) => void;

  @property({ attribute: false })
  accessor onComplete!: () => void;

  @property({ attribute: false })
  accessor onOptionsChange: ((options: SelectTag[]) => void) | undefined =
    undefined;

  @property({ attribute: false })
  accessor optionEdits: TagOptionEdits = 'all';

  @property({ attribute: false })
  accessor options!: ReadonlySignal<SelectTag[]>;

  private readonly selectedIndex$ = signal(0);

  @property({ attribute: false })
  accessor value!: ReadonlySignal<string[]>;

  @property({ attribute: false })
  accessor initialDraftText: string | undefined;

  @property({ attribute: false })
  accessor wording: TagManagerOptions['wording'] = undefined;

  /** See `TagSelectOptions.std`: the popup renders outside the editor. */
  @property({ attribute: false })
  accessor std: BlockStdScope | undefined = undefined;

  private say(wording: ChromeWording, params: TranslationParams = {}) {
    // Filled here too: a host's own resolver may take the wording alone.
    return fillPlaceholders(
      (this.wording ?? englishWording)(wording, params),
      params
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-multi-tag-select': MultiTagSelect;
  }
}

const popMobileTagSelect = (target: PopupTarget, ops: TagSelectOptions) => {
  const tagManager = new TagManager(ops);
  const say = ops.wording ?? englishWording;
  if (ops.initialDraftText) {
    tagManager.text$.value = ops.initialDraftText;
  }
  const onInput = (e: InputEvent) => {
    tagManager.text$.value = (e.target as HTMLInputElement).value;
  };
  return popMenu(target, {
    options: {
      onClose: () => {
        ops.onComplete?.();
      },
      title: {
        text: ops.name,
      },
      items: [
        () => {
          return html`
            <div
              style="padding: 12px;border-radius: 12px;background-color: ${unsafeCSSVarV2(
                'layer/background/primary'
              )};display: flex;gap:8px 12px;"
            >
              ${ops.value.value.map(id => {
                const option = ops.options.value.find(v => v.id === id);
                if (!option) {
                  return null;
                }
                const style = styleMap({
                  backgroundColor: getColorByColor(option.color),
                  width: 'max-content',
                });
                return html` <div class="${tagContainerStyle}" style=${style}>
                  <div class="${tagTextStyle}">
                    ${tagLabel(option.value, say)}
                  </div>
                </div>`;
              })}
              <input
                .value="${tagManager.text$.value}"
                @input="${onInput}"
                placeholder="${say(TAG_SELECT_PLACEHOLDER)}"
                type="text"
                data-testid="tag-select-input"
                style="outline: none;border: none;flex:1;min-width: 10px"
              />
            </div>
          `;
        },
        menu.group({
          items: [
            menu.dynamic(() => {
              const options = tagManager.filteredOptions$.value;
              return options.flatMap(option => [
                ...(option.heading
                  ? [() => optionHeading(option.heading ?? '')]
                  : []),
                menu.action({
                  postfix:
                    ops.mode === 'single' &&
                    ops.onOptionsChange &&
                    (ops.optionEdits ?? 'all') === 'all' &&
                    !option.isCreate
                      ? html`<button
                        type="button"
                        class="${mobileEditStyle}"
                        aria-label=${fillPlaceholders(say(TAG_OPTION_EDIT, { name: tagLabel(option.value, say) }), { name: tagLabel(option.value, say) })}
                        aria-haspopup="menu"
                        data-testid="option-more"
                        @click=${(event: MouseEvent) => {
                          event.stopPropagation();
                          popMenu(
                            popupTargetFromElement(
                              event.currentTarget as HTMLElement
                            ),
                            {
                              options: {
                                title: { text: tagLabel(option.value, say) },
                                items: [
                                  groupChoices(option.group, say, group =>
                                    tagManager.changeTag({
                                      id: option.id,
                                      group,
                                    })
                                  ),
                                ],
                              },
                            }
                          );
                        }}
                      >${MoreHorizontalIcon()}</button>`
                      : undefined,
                  name: option.value,
                  label: () => {
                    const style = styleMap({
                      backgroundColor: getColorByColor(option.color),
                      width: 'max-content',
                    });
                    return html`
                      <div style="display: flex; align-items:center;">
                        ${
                          option.isCreate
                            ? html` <div style="margin-right: 8px;">
                              ${say(TAG_SELECT_CREATE)}
                            </div>`
                            : ''
                        }
                        <div class="${tagContainerStyle}" style=${style}>
                          <div class="${tagTextStyle}">
                            ${tagLabel(option.value, say)}
                          </div>
                        </div>
                      </div>
                    `;
                  },
                  testId: option.isCreate ? 'tag-select-create' : undefined,
                  select: () => {
                    option.select();
                    return false;
                  },
                }),
              ]);
            }),
          ],
        }),
      ],
    },
  });
};

export type TagSelectOptions = {
  name: string;
  minWidth?: number;
  container?: HTMLElement;
  /**
   * The editor the opener renders in, for the colour grid's framework pages
   * (ADR 0036 amendment of 2026-10-14); absent, the ten chip colours alone.
   */
  std?: BlockStdScope;
} & TagManagerOptions;
/**
 * The tag selector stays inside the window, every option reachable (product
 * owner's acceptance of the database work: no entry of a menu is ever
 * unreachable). It is placed `fixed` against the window, its options list
 * capped at 400px by its style: in a short window the field, the hint and
 * the list ran past the bottom edge. The LIST is capped at the room the
 * field and the hint leave, and scrolls; the field stays in view. A list
 * that fits keeps the cap of its style.
 */
const fitOptionsToWindow = size({
  padding: WINDOW_PADDING,
  apply({ availableHeight, elements }) {
    const list = elements.floating.querySelector<HTMLElement>(
      `.${selectOptionsContainerStyle}`
    );
    if (!list) return;
    // The list at the height its style allows (400px), measured bare.
    list.style.maxHeight = '';
    const styled = parseFloat(getComputedStyle(list).maxHeight);
    const room =
      availableHeight - (elements.floating.offsetHeight - list.offsetHeight);
    capToRoom(list, Number.isNaN(styled) ? room : Math.min(room, styled));
  },
});

export const popTagSelect = (target: PopupTarget, ops: TagSelectOptions) => {
  if (IS_MOBILE) {
    const handler = popMobileTagSelect(target, ops);
    return () => {
      handler.close();
    };
  }
  const component = new MultiTagSelect();
  if (ops.mode) {
    component.mode = ops.mode;
  }
  const width = target.targetRect.getBoundingClientRect().width;
  component.style.width = `${Math.max(ops.minWidth ?? width, width)}px`;
  component.value = ops.value;
  component.onChange = ops.onChange;
  component.options = ops.options;
  component.onOptionsChange = ops.onOptionsChange;
  component.optionEdits = ops.optionEdits ?? 'all';
  component.initialDraftText = ops.initialDraftText;
  component.wording = ops.wording;
  component.std = ops.std;
  component.onComplete = () => {
    ops.onComplete?.();
    remove();
  };
  const remove = createPopup(target, component, {
    onClose: ops.onComplete,
    middleware: [
      autoPlacement({
        allowedPlacements: [
          'bottom-start',
          'bottom-end',
          'top-start',
          'top-end',
        ],
      }),
      offset({ mainAxis: -36 }),
      shift(),
      fitOptionsToWindow,
    ],
    container: ops.container,
  });
  return remove;
};
