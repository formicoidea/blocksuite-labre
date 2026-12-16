import {
  CodeBlockModel,
  ListBlockModel,
  NoteBlockModel,
  NoteDisplayMode,
  ParagraphBlockModel,
  type RootBlockModel,
} from '@labre/affine-model';
import { focusTextModel, type RichText } from '@labre/affine-rich-text';
import { TitleBandProvider, translateKey } from '@labre/affine-shared/services';
import { matchModels } from '@labre/affine-shared/utils';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import {
  type BlockComponent,
  type BlockStdScope,
  ShadowlessElement,
} from '@labre/std';
import type { Store } from '@labre/store';
import { effect } from '@preact/signals-core';
import { css, html, nothing, type TemplateResult } from 'lit';
import { property, query, state } from 'lit/decorators.js';

import { DOC_TITLE_PLACEHOLDER } from './translations';

const DOC_BLOCK_CHILD_PADDING = 24;

/** What a host draws in one of the title's slots; `nothing` draws none. */
export type TitleSlot = (
  docId: string,
  readonly: boolean
) => TemplateResult | typeof nothing;

export class DocTitle extends SignalWatcher(WithDisposable(ShadowlessElement)) {
  static override styles = css`
    /*
     * The page title's family is a host's to choose (labre ADR-0049 §5: the
     * Labre app sets Cabinet Grotesk); headings H1 to H6 stay in the body
     * family. Unset, the title keeps the body family, DESIGN.md's One Family
     * Rule.
     */
    .doc-title-container {
      box-sizing: border-box;
      font-family: var(
        --labre-doc-title-font-family,
        var(--affine-font-family)
      );
      font-size: var(--affine-font-base);
      line-height: var(--affine-line-height);
      color: var(--affine-text-primary-color);
      font-size: 40px;
      line-height: 50px;
      font-weight: 700;
      outline: none;
      resize: none;
      border: 0;
      width: 100%;
      max-width: var(--affine-editor-width);
      margin-left: auto;
      margin-right: auto;
      padding: 38px 0;

      padding-left: var(
        --affine-editor-side-padding,
        ${DOC_BLOCK_CHILD_PADDING}px
      );
      padding-right: var(
        --affine-editor-side-padding,
        ${DOC_BLOCK_CHILD_PADDING}px
      );
    }

    /* Extra small devices (phones, 640px and down) */
    @container viewport (width <= 640px) {
      .doc-title-container {
        padding-left: ${DOC_BLOCK_CHILD_PADDING}px;
        padding-right: ${DOC_BLOCK_CHILD_PADDING}px;
      }
    }

    .doc-title-container.doc-title-container-with-band {
      padding-bottom: 8px;
    }

    .doc-title-actions,
    .doc-title-band,
    .doc-title-footer {
      box-sizing: border-box;
      width: 100%;
      max-width: var(--affine-editor-width);
      margin-left: auto;
      margin-right: auto;
      padding: 0 var(--affine-editor-side-padding, ${DOC_BLOCK_CHILD_PADDING}px)
        24px;
    }

    @container viewport (width <= 640px) {
      .doc-title-actions,
      .doc-title-band,
      .doc-title-footer {
        padding-left: ${DOC_BLOCK_CHILD_PADDING}px;
        padding-right: ${DOC_BLOCK_CHILD_PADDING}px;
      }
    }

    .doc-title-container-empty::before {
      content: attr(data-placeholder);
      color: var(--affine-placeholder-color);
      position: absolute;
      opacity: 0.5;
      pointer-events: none;
    }

    .doc-title-container-with-icon {
      display: flex;
      align-items: flex-start;
      gap: 0.25em;
    }

    .doc-title-container-with-icon > rich-text {
      flex: 1;
      min-width: 0;
    }

    .doc-title-container-with-icon::before {
      margin-inline-start: 1.5em;
    }

    .doc-title-icon {
      display: grid;
      place-items: center;
      flex: none;
      width: 1.25em;
      height: 1.25em;
      color: var(--affine-text-secondary-color);
    }

    .doc-title-icon > button {
      display: grid;
      place-items: center;
      width: 100%;
      height: 100%;
      font: inherit;
      color: inherit;
      background: none;
      border: none;
      border-radius: 8px;
      padding: 0;
      cursor: pointer;
    }

    /*
     * The host's actions take the top of the title's padding: on one row the
     * text sits where it sits without them (6 + 28 + 4 = 38px), a second row
     * on a narrow screen pushes the text down instead of covering it. Shown
     * by opacity alone (on hover of the title or of the row, on focus, and
     * always where nothing hovers), so revealing them moves nothing.
     */
    .doc-title-actions {
      min-height: 34px;
      padding-top: 6px;
      padding-bottom: 0;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px;
      font-family: var(--affine-font-family);
      font-size: var(--affine-font-sm);
      font-weight: 400;
      line-height: 22px;
      opacity: 0;
      transition: opacity 150ms ease-out;
    }

    /* The footer's spacing is its content's: the band's 24px stay the band's. */
    .doc-title-footer {
      padding-bottom: 0;
    }

    .doc-title-actions + .doc-title-container {
      padding-top: 4px;
    }

    .doc-title-actions:hover,
    .doc-title-actions:focus-within,
    .doc-title-actions:has(+ .doc-title-container:hover) {
      opacity: 1;
    }

    @media (hover: none), (pointer: coarse) {
      .doc-title-actions {
        opacity: 1;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .doc-title-actions {
        transition: none;
      }
    }

    .doc-title-container:disabled {
      background-color: transparent;
    }
  `;

  private _getOrCreateFirstPageVisibleNote() {
    const note = this._rootModel?.children.find(
      (child): child is NoteBlockModel =>
        matchModels(child, [NoteBlockModel]) &&
        child.props.displayMode !== NoteDisplayMode.EdgelessOnly
    );
    if (note) return note;

    const noteId = this.doc.addBlock('affine:note', {}, this._rootModel, 0);
    return this.doc.getBlock(noteId)?.model as NoteBlockModel;
  }

  /**
   * Leaves the title for `bodyBlockId`: the title loses the caret (its text
   * is already stored, so that is all "validating" it means), then the block
   * takes the caret where it can, through its `focusFirstCell` (a database
   * block's: the first cell of a table, the first card's or row's title in
   * editing on a kanban, a gallery or a list). A block without one, or a
   * view without rows, keeps nothing focused. Writes nothing.
   */
  private _leaveForBodyBlock(std: BlockStdScope, blockId: string) {
    this.inlineEditor?.setInlineRange(null);
    this.inlineEditor?.rootElement?.blur();
    const block = std.view.getBlock(blockId) as
      | (BlockComponent & { focusFirstCell?: () => void })
      | null;
    block?.focusFirstCell?.();
  }

  private readonly _onTitleKeyDown = (event: KeyboardEvent) => {
    // The host's controls beside the text keep their own keys: Enter on an
    // action, or in a field under the title, never splits the title.
    if (
      (event.target as Element).closest(
        '.doc-title-icon, .doc-title-actions, .doc-title-footer'
      )
    )
      return;
    if (event.isComposing || this.doc.readonly) return;
    if (!this._std) return;

    if (
      this.bodyBlockId !== undefined &&
      (event.key === 'Enter' || event.key === 'ArrowDown')
    ) {
      this._std.event.active = true;
      event.preventDefault();
      event.stopPropagation();
      this._leaveForBodyBlock(this._std, this.bodyBlockId);
      return;
    }

    if (event.key === 'Enter') {
      this._std.event.active = true;
      event.preventDefault();
      event.stopPropagation();

      const inlineRange = this.inlineEditor?.getInlineRange();
      if (inlineRange) {
        const rightText = this._rootModel?.props.title.split(inlineRange.index);
        const newFirstParagraphId = this.doc.addBlock(
          'affine:paragraph',
          { text: rightText },
          this._getOrCreateFirstPageVisibleNote(),
          0
        );
        if (this._std) focusTextModel(this._std, newFirstParagraphId);
      }
    } else if (event.key === 'ArrowDown') {
      this._std.event.active = true;
      event.preventDefault();
      event.stopPropagation();

      const note = this._getOrCreateFirstPageVisibleNote();
      const firstText = note?.children.find(block =>
        matchModels(block, [
          ParagraphBlockModel,
          ListBlockModel,
          CodeBlockModel,
        ])
      );
      if (firstText) {
        if (this._std) focusTextModel(this._std, firstText.id);
      } else {
        const newFirstParagraphId = this.doc.addBlock(
          'affine:paragraph',
          {},
          note,
          0
        );
        if (this._std) focusTextModel(this._std, newFirstParagraphId);
      }
    } else if (event.key === 'Tab') {
      // A document's title keeps Tab, as its paragraphs do (upstream): Tab
      // there would leave the text for whatever follows the editor. The
      // page of one block (`bodyBlockId`, a base's full page) lets it go to
      // that block's controls, its view toolbar first (#678).
      if (this.bodyBlockId !== undefined) return;
      // Shift+Tab can return to the host's actions when the row is rendered.
      if (event.shiftKey && this.querySelector('.doc-title-actions')) return;
      event.preventDefault();
      event.stopPropagation();
    }
  };

  private readonly _updateTitleInMeta = () => {
    if (!this._rootModel) return;
    this.doc.workspace.meta.setDocMeta(this.doc.id, {
      title: this._rootModel.props.title.toString(),
    });
  };

  private get _std() {
    return this._viewport?.querySelector('editor-host')?.std;
  }

  private get _placeholder() {
    return this._std
      ? translateKey(this._std, ...DOC_TITLE_PLACEHOLDER)
      : DOC_TITLE_PLACEHOLDER[1];
  }

  private get _rootModel() {
    return this.doc.root as RootBlockModel | null;
  }

  private get _viewport() {
    return (
      this.closest<HTMLElement>('.affine-page-viewport') ??
      this.closest<HTMLElement>('.affine-edgeless-viewport')
    );
  }

  get inlineEditor() {
    return this._richTextElement.inlineEditor;
  }

  get inlineEditorContainer() {
    return this._richTextElement.inlineEditorContainer;
  }

  override connectedCallback() {
    super.connectedCallback();

    this._isReadonly = this.doc.readonly;
    this._disposables.add(
      effect(() => {
        if (this._isReadonly !== this.doc.readonly) {
          this._isReadonly = this.doc.readonly;
          this.requestUpdate();
        }
      })
    );

    this._disposables.addFromEvent(this, 'keydown', this._onTitleKeyDown);

    // Workaround for inline editor skips composition event
    this._disposables.addFromEvent(
      this,
      'compositionstart',
      () => (this._isComposing = true)
    );

    this._disposables.addFromEvent(
      this,
      'compositionend',
      () => (this._isComposing = false)
    );

    const updateMetaTitle = () => {
      this._updateTitleInMeta();
      this.requestUpdate();
    };

    if (this._rootModel) {
      const rootModel = this._rootModel;
      rootModel.props.title.yText.observe(updateMetaTitle);
      this._disposables.add(() => {
        rootModel.props.title.yText.unobserve(updateMetaTitle);
      });
    }
  }

  /**
   * The `std` the title band reads its seams from, when the band belongs
   * here: in the page view, never inside a note on the canvas, where
   * `edgeless-page-block-title` draws the band itself (ADR 0035 §11), so a
   * host that renders this title in the note header does not get two.
   */
  private get _bandStd() {
    if (this.closest('edgeless-page-block-title')) return null;
    const std = this._std;
    return std?.getOptional(TitleBandProvider) ? std : null;
  }

  override firstUpdated() {
    // `<doc-title>` sits beside the editor host, not inside it: on the first
    // frame the host may not carry its `std` yet, and without one the band
    // cannot read its seam. One more render once it has mounted.
    if (this._std) return;
    const frame = requestAnimationFrame(() => this.requestUpdate());
    this._disposables.add(() => cancelAnimationFrame(frame));
  }

  override render() {
    const isEmpty = !this._rootModel?.props.title.length && !this._isComposing;
    const bandStd = this._bandStd;
    const { id, readonly } = this.doc;
    const icon = this.titleIcon?.(id, readonly) ?? nothing;
    const actions = this.titleActions?.(id, readonly) ?? nothing;
    const footer = this.titleFooter?.(id, readonly) ?? nothing;

    return html`
      ${
        actions === nothing
          ? nothing
          : html`<div class="doc-title-actions">${actions}</div>`
      }
      <div
        class="doc-title-container ${
          isEmpty ? 'doc-title-container-empty' : ''
        } ${bandStd ? 'doc-title-container-with-band' : ''} ${
          icon === nothing ? '' : 'doc-title-container-with-icon'
        }"
        data-block-is-title="true"
        data-placeholder=${this._placeholder}
      >
        ${
          icon === nothing
            ? nothing
            : html`<span class="doc-title-icon" contenteditable="false"
              >${icon}</span
            >`
        }
        <rich-text
          .yText=${this._rootModel?.props.title.yText}
          .undoManager=${this.doc.history.undoManager}
          .verticalScrollContainerGetter=${() => this._viewport}
          .readonly=${this.doc.readonly}
          .enableFormat=${false}
          .wrapText=${this.wrapText}
        ></rich-text>
      </div>
      ${
        footer === nothing
          ? nothing
          : html`<div class="doc-title-footer">${footer}</div>`
      }
      ${
        bandStd
          ? html`<div class="doc-title-band">
            <labre-title-band
              .std=${bandStd}
              .docId=${this.doc.id}
              .surface=${'page'}
            ></labre-title-band>
          </div>`
          : nothing
      }
    `;
  }

  @state()
  private accessor _isComposing = false;

  @state()
  private accessor _isReadonly = false;

  @query('rich-text')
  private accessor _richTextElement!: RichText;

  @property({ attribute: false })
  accessor doc!: Store;

  /** Optional host metadata, outside the editable title and its undo history.
   * A host can read a signal here without remounting the rich text on change.
   * `nothing` draws no cell: the text starts where the content does. */
  @property({ attribute: false })
  accessor titleIcon: TitleSlot | undefined = undefined;

  /**
   * Optional host controls drawn in the title's top padding (« Add an icon »),
   * shown on hover, on focus and always under a coarse pointer, so revealing
   * them never moves the title. Their keys are their own. `nothing` draws
   * nothing.
   */
  @property({ attribute: false })
  accessor titleActions: TitleSlot | undefined = undefined;

  /**
   * Optional host content right under the title, before the band, in the
   * title's column (a base's description). Its keys are its own: Enter there
   * never leaves the title. `nothing` draws nothing.
   */
  @property({ attribute: false })
  accessor titleFooter: TitleSlot | undefined = undefined;

  @property({ attribute: false })
  accessor wrapText = true;

  /**
   * The block that is the page's body, when the document's note is not (a
   * database's full page, ADR 0035 B13: the document holds the database
   * block and its schema blocks in a note the page never draws). Set, the
   * title has no body of its own: Enter and ArrowDown leave the title for
   * this block and never add or focus a paragraph, so nothing is ever
   * written to the note. Unset (the default), Enter splits the title into a
   * first paragraph and ArrowDown focuses or creates one, as in 0.48.
   *
   * Reflected as `body-block-id`: the database block reads it to know it is
   * drawn as the page under this heading (its standalone layout, ADR 0035
   * amendment of 2026-10-28). Unset, Lit draws no attribute.
   */
  @property({ attribute: 'body-block-id', reflect: true })
  accessor bodyBlockId: string | undefined = undefined;
}
