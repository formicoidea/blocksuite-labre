import { TextUtils } from '@labre/affine-block-surface';
import { formatBlockCommand } from '@labre/affine-inline-preset';
import {
  DefaultTheme,
  EDGELESS_TEXT_BLOCK_MIN_HEIGHT,
  EDGELESS_TEXT_BLOCK_MIN_WIDTH,
  type EdgelessTextBlockModel,
  EdgelessTextBlockSchema,
  ListBlockModel,
  ParagraphBlockModel,
} from '@labre/affine-model';
import { focusTextModel } from '@labre/affine-rich-text';
import {
  FontLoaderService,
  ThemeProvider,
} from '@labre/affine-shared/services';
import {
  handleNativeRangeAtPoint,
  matchModels,
} from '@labre/affine-shared/utils';
import { Bound, clamp, type SerializedXYWH } from '@labre/global/gfx';
import type { BlockComponent } from '@labre/std';
import { BlockSelection, GfxBlockComponent, TextSelection } from '@labre/std';
import { GfxViewInteractionExtension } from '@labre/std/gfx';
import { computed, effect } from '@preact/signals-core';
import { css, html } from 'lit';
import { query, state } from 'lit/decorators.js';
import { type StyleInfo, styleMap } from '@labre/global/lit';

export class EdgelessTextBlockComponent extends GfxBlockComponent<EdgelessTextBlockModel> {
  static override styles = css`
    .edgeless-text-block-container[data-max-width='false'] .inline-editor span {
      word-break: keep-all !important;
      text-wrap: nowrap !important;
    }

    .edgeless-text-block-container affine-paragraph,
    affine-list {
      color: var(--edgeless-text-color);
      font-family: var(--edgeless-text-font-family);
      font-style: var(--edgeless-text-font-style);
      font-weight: var(--edgeless-text-font-weight);
      text-align: var(--edgeless-text-text-align);
    }

    /*
     * Locking a text block is meant to stop accidental edits, not to stop
     * navigation, so links stay reachable inside otherwise inert content.
     */
    .edgeless-text-block-container .locked-content a[href] {
      pointer-events: auto;
      cursor: pointer;
    }
  `;

  /**
   * What last happened to this text: an edit of this client's, a new box (it
   * moved it, resized it, undid), or a change of someone else's. The author of
   * a change measures it, and nobody else: `xywh` is one value, so a second
   * measure, taken by a client that only draws the text, could take back the
   * move the author makes next (#921).
   */
  private _lastChange: 'edit' | 'box' | 'peer' | null = null;

  private _isStoring = false;

  /** The last box this text had, for when an undo leaves it with none. */
  private _lastBox: SerializedXYWH | undefined;

  private get _shownBox() {
    return this.model.xywh ?? this._lastBox;
  }

  private _layoutSize = { w: 0, h: 0 };

  private readonly _resizeObserver = new ResizeObserver(([entry]) => {
    // The layout size, not the one on screen: no zoom, no rotation, and no
    // stale transform of a block that left the viewport.
    const { inlineSize, blockSize } = entry.borderBoxSize[0];
    this._layoutSize = { w: inlineSize, h: blockSize };

    if (this._lastChange === 'edit') {
      // Once: what an image adds when it comes in later is no step to undo.
      this._lastChange = 'box';
      this._storeBox();
    } else if (this._lastChange === 'box' || this._editing) {
      // Neither is a step to undo. A move is its own step, and an undo brings
      // its own box back, except the one a co-author wrote over. And two people
      // typing in this text at once each measured it without the other's last
      // words: whoever is in it corrects the box.
      this.correctBox();
    }
    this._showLaidOutBox();
  });

  /** Observing again measures once, even a size that did not change. */
  private _measureAgain() {
    this._resizeObserver.unobserve(this._textContainer);
    this._resizeObserver.observe(this._textContainer, { box: 'border-box' });
  }

  /** Off screen: laid out without its content, down to its least width. */
  private get _isIdle() {
    return this.classList.contains('block-idle');
  }

  /** The box around what is laid out, when it is not the one stored. */
  private _laidOutBox(): SerializedXYWH | null {
    const { w, h } = this._layoutSize;
    const known = this._shownBox;
    if (!known || !h || this._isIdle) return null;

    const { hasMaxWidth, scale } = this.model.props;
    const bound = Bound.deserialize(known);
    const width = hasMaxWidth
      ? bound.w
      : Math.max(w * scale, EDGELESS_TEXT_BLOCK_MIN_WIDTH);
    const height = h * scale;
    // Within a pixel of the text it is another browser's rounding.
    const isRight =
      Math.abs(bound.w - width) < scale && Math.abs(bound.h - height) < scale;
    return isRight && this.model.xywh
      ? null
      : new Bound(bound.x, bound.y, width, height).serialize();
  }

  /**
   * The box to store, if the one stored is wrong. Nothing when the size cannot
   * be known here and now, off screen or in a fallback font: the next gesture
   * asks again.
   */
  private _measureBox(): SerializedXYWH | null {
    if (this.store.readonly) return null;
    const xywh = this._laidOutBox();
    if (this._isIdle || (xywh && !this._hasItsFonts())) {
      this._lastChange = null;
      return null;
    }
    return xywh;
  }

  /**
   * While the stored box is wrong, the pointer, the marquee, the selection
   * frame and the culling go by what is drawn. This bound is never stored.
   */
  private _showLaidOutBox() {
    const xywh = this._isIdle
      ? this._movedExternalBox()
      : (this._laidOutBox() ?? undefined);
    if (this.model.externalXYWH === xywh) return;
    this.model.externalXYWH = xywh;
    this.gfx.grid.update(this.model);
  }

  /** Off screen the size is the last one drawn, but a peer may move the text. */
  private _movedExternalBox() {
    const { externalXYWH } = this.model;
    if (!externalXYWH || !this._shownBox) return undefined;
    const { x, y } = Bound.deserialize(this._shownBox);
    const { w, h } = Bound.deserialize(externalXYWH);
    return new Bound(x, y, w, h).serialize();
  }

  private _hasItsFonts() {
    const loader = this.std.getOptional(FontLoaderService);
    return Array.from(
      this._textContainer.querySelectorAll('[data-v-text]')
    ).every(text => {
      const { fontFamily, fontWeight, fontStyle } = getComputedStyle(text);
      const family = fontFamily.split(',')[0].replace(/["']/g, '').trim();
      return loader?.isLoaded(family, fontWeight, fontStyle) ?? true;
    });
  }

  /** Store the box in the history: the edit that changed it is there too. */
  private _storeBox() {
    const xywh = this._measureBox();
    if (xywh) this._write(() => this._setBox(xywh));
  }

  /**
   * Store the right box, outside the history, if the one stored is wrong or
   * absent. For the gestures of someone on this text: opening a document or
   * looking at it writes nothing.
   */
  correctBox() {
    const xywh = this._measureBox();
    if (xywh) this._correctTo(xywh);
  }

  private _correctTo(xywh: SerializedXYWH) {
    this._write(() =>
      this.store.history.correct(this.model.yBlock, 'prop:xywh', () =>
        this._setBox(xywh)
      )
    );
  }

  private _setBox(xywh: SerializedXYWH) {
    this.store.updateBlock(this.model, { xywh });
  }

  /** The box written is no change to the text: nothing to measure again. */
  private _write(write: () => void) {
    this._isStoring = true;
    write();
    this._isStoring = false;
  }

  override beforeTransform() {
    this.correctBox();
  }

  private _isOrHolds(id: string) {
    let model = this.store.getModelById(id);
    while (model && model !== this.model) model = this.store.getParent(model);
    return model === this.model;
  }

  private readonly _style$ = computed(() => {
    const {
      color$: { value: color },
      fontFamily$: { value: fontFamily },
      fontStyle$: { value: fontStyle },
      fontWeight$: { value: fontWeight },
      textAlign$: { value: textAlign },
    } = this.model.props;
    return {
      color,
      fontFamily,
      fontStyle,
      fontWeight,
      textAlign,
    };
  });

  /** Whether the content fits in `width`, in the text's own units, unscaled. */
  checkWidthOverflow(width: number) {
    let wValid = true;

    const oldWidthStr = this._textContainer.style.width;
    this._textContainer.style.width = `${width}px`;
    if (
      this.childrenContainer.scrollWidth > this.childrenContainer.offsetWidth
    ) {
      wValid = false;
    }
    this._textContainer.style.width = oldWidthStr;

    return wValid;
  }

  override connectedCallback() {
    super.connectedCallback();

    this.disposables.add(
      this.model.propsUpdated.subscribe(({ key }) => {
        this.updateComplete
          .then(() => {
            const command = this.std.command;
            const blockSelections = this.model.children.map(child =>
              this.std.selection.create(BlockSelection, {
                blockId: child.id,
              })
            );

            if (key === 'fontStyle') {
              command.exec(formatBlockCommand, {
                blockSelections,
                styles: {
                  italic: null,
                },
              });
            } else if (key === 'color') {
              command.exec(formatBlockCommand, {
                blockSelections,
                styles: {
                  color: null,
                },
              });
            } else if (key === 'fontWeight') {
              command.exec(formatBlockCommand, {
                blockSelections,
                styles: {
                  bold: null,
                },
              });
            }
          })
          .catch(console.error);
      })
    );
  }

  override firstUpdated(props: Map<string, unknown>) {
    super.firstUpdated(props);

    const { disposables, std } = this;
    const edgelessSelection = this.gfx.selection;

    disposables.add(
      edgelessSelection.slots.updated.subscribe(() => {
        if (edgelessSelection.has(this.model.id) && edgelessSelection.editing) {
          if (!this._editing) this.correctBox();
          this._editing = true;
        } else {
          this._editing = false;
        }
      })
    );

    // Also when it comes back on screen: it may have changed out of sight.
    disposables.add(
      effect(() => {
        if (this.transformState$.value === 'active') this._measureAgain();
      })
    );
    disposables.add(() => this._resizeObserver.disconnect());

    this._lastBox = this.model.xywh;
    disposables.add(
      this.store.slots.blockUpdated.subscribe(payload => {
        if (
          !this._isOrHolds(
            payload.type === 'delete' ? payload.parent : payload.id
          )
        ) {
          return;
        }
        const isBox =
          payload.type === 'update' &&
          payload.id === this.model.id &&
          payload.props.key === 'xywh';
        if (isBox) {
          if (this.model.xywh) this._lastBox = this.model.xywh;
          this._showLaidOutBox();
        }
        if (this._isStoring) return;
        if (!payload.isLocal) {
          this._lastChange = 'peer';
          return;
        }

        const { undoing, redoing } = this.store.history.undoManager;
        this._lastChange = isBox || undoing || redoing ? 'box' : 'edit';
        // Two people wrote the box at once and one of them undid: Yjs leaves
        // no box at all, and the text would go to the origin for everyone.
        if (isBox && !this.model.xywh && this._lastBox) {
          this._correctTo(this._lastBox);
        }
        // A change that leaves the size as it was fires nothing by itself, and
        // the box may have been wrong before it.
        this._measureAgain();
      })
    );

    disposables.addFromEvent(this._textContainer, 'click', e => {
      if (!this._editing) return;

      const containerRect = this._textContainer.getBoundingClientRect();
      const isTop = e.clientY < containerRect.top + containerRect.height / 2;

      let newParagraphId: string | null = null;
      if (isTop) {
        const firstChild = this.model.firstChild();
        if (
          !firstChild ||
          !matchModels(firstChild, [ListBlockModel, ParagraphBlockModel])
        ) {
          newParagraphId = this.store.addBlock(
            'affine:paragraph',
            {},
            this.model.id,
            0
          );
        }
      } else {
        const lastChild = this.model.lastChild();
        if (
          !lastChild ||
          !matchModels(lastChild, [ListBlockModel, ParagraphBlockModel])
        ) {
          newParagraphId = this.store.addBlock(
            'affine:paragraph',
            {},
            this.model.id
          );
        }
      }

      if (newParagraphId) {
        std.selection.setGroup('note', [
          std.selection.create(TextSelection, {
            from: {
              blockId: newParagraphId,
              index: 0,
              length: 0,
            },
            to: null,
          }),
        ]);
      }
    });

    disposables.addFromEvent(this._textContainer, 'focusout', () => {
      if (!this._editing) return;

      this.std.selection.clear();
    });

    let composingWidth = EDGELESS_TEXT_BLOCK_MIN_WIDTH;
    disposables.addFromEvent(this, 'compositionupdate', () => {
      composingWidth = Math.max(
        this._textContainer.offsetWidth,
        EDGELESS_TEXT_BLOCK_MIN_HEIGHT
      );
    });
    disposables.addFromEvent(this, 'compositionend', () => {
      if (this.model.props.hasMaxWidth) {
        composingWidth = EDGELESS_TEXT_BLOCK_MIN_WIDTH;
        return;
      }
      // when IME finish container will crash to a small width, so
      // we set a max width to prevent this
      this._textContainer.style.width = `${composingWidth}px`;
      // The width drawn is not stored yet when the font is still to come.
      this.store.updateBlock(this.model, {
        hasMaxWidth: true,
        xywh: this.model.externalXYWH,
      });
      requestAnimationFrame(() => {
        this._textContainer.style.width = '';
      });
    });
  }

  override getCSSTransform(): string {
    const viewport = this.gfx.viewport;
    const { translateX, translateY, zoom } = viewport;
    const bound = Bound.deserialize(this._shownBox);

    const scaledX = bound.x * zoom;
    const scaledY = bound.y * zoom;
    const deltaX = scaledX - bound.x;
    const deltaY = scaledY - bound.y;

    return `translate(${translateX + deltaX}px, ${translateY + deltaY}px) scale(${zoom * this.model.props.scale})`;
  }

  override getRenderingRect() {
    const { scale, rotate, hasMaxWidth } = this.model.props;
    const bound = Bound.deserialize(this._shownBox);
    const w = hasMaxWidth ? bound.w / scale : undefined;

    return {
      x: bound.x,
      y: bound.y,
      w,
      h: bound.h / scale,
      rotate,
      zIndex: this.toZIndex(),
    };
  }

  override renderGfxBlock() {
    const { model } = this;
    const { rotate, hasMaxWidth } = model.props;
    const editing = this._editing;
    const containerStyle: StyleInfo = {
      transform: `rotate(${rotate}deg)`,
      transformOrigin: 'center',
      border: `1px solid ${editing ? 'var(--affine-primary-color)' : 'transparent'}`,
      borderRadius: '4px',
      boxSizing: 'border-box',
      boxShadow: editing
        ? '0px 0px 0px 2px color-mix(in srgb, var(--affine-primary-color) 30%, transparent)'
        : 'none',
      fontWeight: '400',
      lineHeight: 'var(--affine-line-height)',
      minWidth: !hasMaxWidth ? '220px' : undefined,
    };

    this.contentEditable = String(editing && !this.store.readonly$.value);

    return html`
      <div
        class="edgeless-text-block-container"
        data-max-width="${hasMaxWidth}"
        style=${styleMap(containerStyle)}
      >
        <div
          class=${!editing && this.model.isLocked() ? 'locked-content' : ''}
          style=${styleMap({
            pointerEvents: editing ? 'auto' : 'none',
            userSelect: editing ? 'auto' : 'none',
          })}
        >
          ${this.renderPageContent()}
        </div>
      </div>
    `;
  }

  override renderPageContent() {
    const { color, fontFamily, fontStyle, fontWeight, textAlign } =
      this._style$.value;
    const themeProvider = this.std.get(ThemeProvider);
    const textColor = themeProvider.generateColorProperty(
      color,
      DefaultTheme.textColor,
      themeProvider.theme$.value
    );

    const style = styleMap({
      '--edgeless-text-color': textColor,
      '--edgeless-text-font-family': TextUtils.wrapFontFamily(fontFamily),
      '--edgeless-text-font-style': fontStyle,
      '--edgeless-text-font-weight': fontWeight,
      '--edgeless-text-text-align': textAlign,
      '--affine-list-margin': '0',
      '--affine-paragraph-margin': '0',
    });

    return html`
      <div style=${style} class="affine-block-children-container">
        ${this.renderChildren(this.model)}
      </div>
    `;
  }

  tryFocusEnd() {
    const paragraphOrLists = Array.from(
      this.querySelectorAll<BlockComponent>('affine-paragraph, affine-list')
    );
    const last = paragraphOrLists.at(-1);
    if (last) {
      this.host.selection.setGroup('note', [
        this.host.selection.create(TextSelection, {
          from: {
            blockId: last.blockId,
            index: last.model.text?.length ?? 0,
            length: 0,
          },
          to: null,
        }),
      ]);
    }
  }

  @state()
  private accessor _editing = false;

  @query('.edgeless-text-block-container')
  private accessor _textContainer!: HTMLDivElement;

  @query('.affine-block-children-container')
  accessor childrenContainer!: HTMLDivElement;
}

declare global {
  interface HTMLElementTagNameMap {
    'affine-edgeless-text': EdgelessTextBlockComponent;
  }
}

export const EdgelessTextInteraction =
  GfxViewInteractionExtension<EdgelessTextBlockComponent>(
    EdgelessTextBlockSchema.model.flavour,
    {
      resizeConstraint: {
        lockRatio: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
        allowedHandlers: [
          'top-left',
          'top-right',
          'left',
          'right',
          'bottom-left',
          'bottom-right',
        ],
        minWidth: EDGELESS_TEXT_BLOCK_MIN_WIDTH,
      },
      handleResize: context => {
        const { model, view } = context;
        const initialScale = model.props.scale;

        return {
          onResizeStart(context) {
            context.default(context);
            model.stash('scale');
            model.stash('hasMaxWidth');
          },
          onResizeMove(context) {
            const { originalBound, newBound, constraint, lockRatio } = context;

            if (lockRatio) {
              const originalRealWidth = originalBound.w / initialScale;
              const newScale = newBound.w / originalRealWidth;

              model.props.scale = newScale;
              model.props.xywh = newBound.serialize();
            } else {
              if (!view.checkWidthOverflow(newBound.w / initialScale)) {
                return;
              }

              const newRealWidth = clamp(
                newBound.w / initialScale,
                constraint.minWidth,
                constraint.maxWidth
              );

              const curBound = Bound.deserialize(model.xywh);

              model.props.xywh = Bound.serialize({
                ...newBound,
                w: newRealWidth * initialScale,
                h: curBound.h,
              });
              model.props.hasMaxWidth = true;
            }
          },
          onResizeEnd(context) {
            context.default(context);
            model.pop('scale');
            model.pop('hasMaxWidth');
          },
        };
      },

      handleSelection: context => {
        const { gfx, std, view, model } = context;
        return {
          onSelect(context) {
            const { selected, multiSelect, event: e } = context;
            const { editing } = gfx.selection;
            const alreadySelected = gfx.selection.has(model.id);

            // A click on this text is a gesture on it. Being in the selection
            // is not: a marquee, a panel or a resized window put it there. Nor
            // is a click on a text a peer holds: the box would compete with
            // the move they are making.
            if (
              selected &&
              !model.isLocked() &&
              !gfx.selection.hasRemote(model.id)
            ) {
              view.correctBox();
            }

            if (!multiSelect && selected && (alreadySelected || editing)) {
              if (model.isLocked()) return;

              if (alreadySelected && editing) {
                return;
              }

              gfx.selection.set({
                elements: [model.id],
                editing: true,
              });

              view.updateComplete
                .then(() => {
                  if (!view.isConnected) {
                    return;
                  }

                  if (model.children.length === 0) {
                    const blockId = std.store.addBlock(
                      'affine:paragraph',
                      { type: 'text' },
                      model.id
                    );

                    if (blockId) {
                      focusTextModel(std, blockId);
                    }
                  } else {
                    const rect = view
                      .querySelector('.affine-block-children-container')
                      ?.getBoundingClientRect();

                    if (rect) {
                      const offsetY = 8 * gfx.viewport.zoom;
                      const offsetX = 2 * gfx.viewport.zoom;
                      const x = clamp(
                        e.clientX,
                        rect.left + offsetX,
                        rect.right - offsetX
                      );
                      const y = clamp(
                        e.clientY,
                        rect.top + offsetY,
                        rect.bottom - offsetY
                      );
                      handleNativeRangeAtPoint(x, y);
                    } else {
                      handleNativeRangeAtPoint(e.clientX, e.clientY);
                    }
                  }
                })
                .catch(console.error);
            } else {
              return context.default(context);
            }
          },
        };
      },
    }
  );
