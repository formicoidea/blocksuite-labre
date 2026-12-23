import { createLitPortal } from '@labre/affine-components/portal';
import {
  EQUATION_EMPTY_LABEL,
  EQUATION_ERROR_LABEL,
  translateKey,
} from '@labre/affine-shared/services';
import { unsafeCSSVar, unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import { SignalWatcher, WithDisposable } from '@labre/global/lit';
import {
  type BlockComponent,
  type BlockStdScope,
  ShadowlessElement,
} from '@labre/std';
import {
  type InlineEditor,
  ZERO_WIDTH_FOR_EMBED_NODE,
  ZERO_WIDTH_FOR_EMPTY_LINE,
} from '@labre/std/inline';
import type { DeltaInsert } from '@labre/store';
import { signal } from '@preact/signals-core';
import katex from 'katex';
import { css, html, type PropertyValues, render } from 'lit';
import { property } from 'lit/decorators.js';

export class AffineLatexNode extends SignalWatcher(
  WithDisposable(ShadowlessElement)
) {
  static override styles = css`
    affine-latex-node {
      display: inline-block;
    }

    affine-latex-node .affine-latex {
      white-space: nowrap;
      word-break: break-word;
      color: ${unsafeCSSVar('textPrimaryColor')};
      fill: var(--affine-icon-color);
      border-radius: 4px;
      text-decoration: none;
      cursor: pointer;
      user-select: none;
      padding: 1px 2px 1px 0;
      display: grid;
      grid-template-columns: auto 0;
      place-items: center;
      padding: 0 4px;
      margin: 0 2px;
    }
    affine-latex-node .affine-latex:hover {
      background: ${unsafeCSSVar('hoverColor')};
    }
    affine-latex-node .affine-latex[data-selected='true'] {
      background: ${unsafeCSSVar('hoverColor')};
    }

    affine-latex-node .error-placeholder {
      display: flex;
      padding: 2px 4px;
      justify-content: center;
      align-items: flex-start;
      gap: 10px;

      border-radius: 4px;
      background: ${unsafeCSSVarV2('chip/label/red')};

      color: ${unsafeCSSVarV2('text/highlight/fg/red')};
      font-family: Inter;
      font-size: 12px;
      font-weight: 500;
      line-height: normal;
    }

    affine-latex-node .placeholder {
      display: flex;
      padding: 2px 4px;
      justify-content: center;
      align-items: flex-start;

      border-radius: 4px;
      background: ${unsafeCSSVarV2('layer/background/secondary')};

      color: ${unsafeCSSVarV2('text/secondary')};
      font-family: Inter;
      font-size: 12px;
      font-weight: 500;
      line-height: normal;
    }
  `;

  private _editorAbortController: AbortController | null = null;

  private _isEditorOpen = false;

  readonly latex$ = signal('');

  readonly latexEditorSignal = signal('');

  get deltaLatex() {
    return this.delta.attributes?.latex as string;
  }

  get latexContainer() {
    return this.querySelector<HTMLElement>('.latex-container');
  }

  override connectedCallback() {
    const result = super.connectedCallback();

    this.latex$.value = this.deltaLatex;
    this.latexEditorSignal.value = this.deltaLatex;

    this.disposables.add(
      this.latex$.subscribe(latex => {
        this.latexEditorSignal.value = latex;
        if (latex !== this.deltaLatex) {
          this.editor.formatText(
            {
              index: this.startOffset,
              length: this.endOffset - this.startOffset,
            },
            {
              latex,
            }
          );
        }
      })
    );

    this.disposables.add(
      this.latexEditorSignal.subscribe(latex => {
        this.updateComplete
          .then(() => {
            const latexContainer = this.latexContainer;
            if (!latexContainer) return;

            latexContainer.replaceChildren();
            // @ts-expect-error lit hack won't fix
            delete latexContainer['_$litPart$'];

            if (latex.length === 0) {
              render(
                html`<span class="placeholder"
                  >${translateKey(this.std, ...EQUATION_EMPTY_LABEL)}</span
                >`,
                latexContainer
              );
            } else {
              try {
                katex.render(latex, latexContainer, {
                  displayMode: false,
                });
              } catch {
                latexContainer.replaceChildren();
                // @ts-expect-error lit hack won't fix
                delete latexContainer['_$litPart$'];
                render(
                  html`<span class="error-placeholder"
                    >${translateKey(this.std, ...EQUATION_ERROR_LABEL)}</span
                  >`,
                  latexContainer
                );
              }
            }
          })
          .catch(console.error);
      })
    );

    this._editorAbortController?.abort();
    this._editorAbortController = new AbortController();
    this.disposables.add(() => {
      this._editorAbortController?.abort();
    });

    this.disposables.addFromEvent(this, 'click', e => {
      e.preventDefault();
      e.stopPropagation();
      if (this.readonly) {
        return;
      }
      this.toggleEditor();
    });

    return result;
  }

  /**
   * The delta is the source of truth: when it changes underneath us (undo, a
   * remote edit, a paste replacing the node) the signals must follow it,
   * otherwise the node keeps painting the equation it was first created with.
   * While the editor is open the user is the source of truth instead, so the
   * in-flight draft is left alone.
   */
  protected override updated(changedProperties: PropertyValues<this>) {
    super.updated(changedProperties);

    if (!changedProperties.has('delta') || this._isEditorOpen) {
      return;
    }

    const latex = this.deltaLatex;
    if (this.latex$.peek() !== latex) {
      this.latex$.value = latex;
    }
    if (this.latexEditorSignal.peek() !== latex) {
      this.latexEditorSignal.value = latex;
    }
  }

  override render() {
    return html`<span class="affine-latex" data-selected=${this.selected}
      ><div class="latex-container"></div>
      <v-text .str=${ZERO_WIDTH_FOR_EMBED_NODE}></v-text
    ></span>`;
  }

  toggleEditor() {
    const blockComponent = this.closest<BlockComponent>('[data-block-id]');
    if (!blockComponent) return;

    this._editorAbortController?.abort();
    this._editorAbortController = new AbortController();

    blockComponent.selection.setGroup('note', []);

    const portal = createLitPortal({
      template: html`<latex-editor-menu
        .std=${this.std}
        .latexSignal=${this.latexEditorSignal}
        .abortController=${this._editorAbortController}
        .onConfirm=${() =>
          this.editor.setInlineRange({ index: this.endOffset, length: 0 })}
      ></latex-editor-menu>`,
      container: blockComponent.host,
      computePosition: {
        referenceElement: this,
        placement: 'bottom-start',
        autoUpdate: {
          animationFrame: true,
        },
      },
      closeOnClickAway: true,
      abortController: this._editorAbortController,
      shadowDom: false,
      portalStyles: {
        zIndex: 'var(--affine-z-index-popover)',
      },
    });

    this._isEditorOpen = true;
    this._editorAbortController.signal.addEventListener(
      'abort',
      () => {
        this._isEditorOpen = false;
        portal.remove();
        const latex = this.latexEditorSignal.peek();

        // The click that closes the editor has moved the native caret, but its
        // `selectionchange` is still queued. Record it now: once the formula
        // is written, the redrawn line drops a caret the editor has no
        // inline range for.
        const { rootElement } = this.editor;
        const native = document.getSelection();
        const range = this.std.range.value;
        if (native && rootElement && range?.intersectsNode(rootElement)) {
          const reversed =
            !range.collapsed &&
            (native.anchorNode !== range.startContainer ||
              native.anchorOffset !== range.startOffset);
          this.std.range.syncRangeToTextSelection(range, reversed);

          const redraws = latex !== this.deltaLatex && !this.editor.isReadonly;
          if (reversed && redraws) {
            // The redrawn line gets its native range back from left to right.
            const subscription = this.editor.slots.inlineRangeSync.subscribe(
              synced => {
                subscription.unsubscribe();
                if (!synced) return;
                native.setBaseAndExtent(
                  synced.endContainer,
                  synced.endOffset,
                  synced.startContainer,
                  synced.startOffset
                );
              }
            );
          }
        }

        // Never written through `latex$`: from inside its subscription, the
        // block's whole text is replaced by a copy and its inline editor with
        // it. `updated` realigns the signal.
        if (latex !== this.deltaLatex) {
          this.editor.formatText(
            {
              index: this.startOffset,
              length: this.endOffset - this.startOffset,
            },
            {
              latex,
            }
          );
        }
      },
      { once: true }
    );
  }

  get readonly() {
    return this.std.store.readonly;
  }

  @property({ attribute: false })
  accessor delta: DeltaInsert<AffineTextAttributes> = {
    insert: ZERO_WIDTH_FOR_EMPTY_LINE,
  };

  @property({ attribute: false })
  accessor editor!: InlineEditor<AffineTextAttributes>;

  @property({ attribute: false })
  accessor endOffset!: number;

  @property({ attribute: false })
  accessor selected = false;

  @property({ attribute: false })
  accessor startOffset!: number;

  @property({ attribute: false })
  accessor std!: BlockStdScope;
}
