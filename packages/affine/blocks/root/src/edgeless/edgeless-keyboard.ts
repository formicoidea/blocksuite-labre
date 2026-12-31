import { insertLinkByQuickSearchCommand } from '@labre/affine-block-bookmark';
import { EdgelessTextBlockComponent } from '@labre/affine-block-edgeless-text';
import { FrameTool, type PresentToolOption } from '@labre/affine-block-frame';
import {
  DefaultTool,
  EdgelessLegacySlotIdentifier,
  isNoteBlock,
} from '@labre/affine-block-surface';
import { toast } from '@labre/affine-components/toast';
import {
  BrushTool,
  EraserTool,
  HighlighterTool,
} from '@labre/affine-gfx-brush';
import {
  ConnectorTool,
  mountConnectorLabelEditor,
} from '@labre/affine-gfx-connector';
import {
  createGroupFromSelectedCommand,
  ungroupCommand,
} from '@labre/affine-gfx-group';
import {
  getNearestTranslation,
  isElementOutsideViewport,
  isSingleMindMapNode,
} from '@labre/affine-gfx-mindmap';
import { NoteTool } from '@labre/affine-gfx-note';
import { PanTool } from '@labre/affine-gfx-pointer';
import { mountShapeTextEditor, ShapeTool } from '@labre/affine-gfx-shape';
import { TextTool } from '@labre/affine-gfx-text';
import {
  ConnectorElementModel,
  type ConnectorMode,
  EdgelessTextBlockModel,
  GroupElementModel,
  LayoutType,
  MindmapElementModel,
  NoteBlockModel,
  NoteDisplayMode,
  type ShapeElementModel,
} from '@labre/affine-model';
import {
  BLOCK_NAME_TEXT,
  EditPropsStore,
  TelemetryProvider,
  translateKey,
} from '@labre/affine-shared/services';
import { matchModels } from '@labre/affine-shared/utils';
import {
  cycleArmedArtefact,
  EDGELESS_TOOLBAR_WIDGET,
  EdgelessCommandMenu,
  type EdgelessToolbarWidget,
} from '@labre/affine-widget-edgeless-toolbar';
import { IS_MAC } from '@labre/global/env';
import { Bound, getCommonBound } from '@labre/global/gfx';
import {
  SurfaceSelection,
  TextSelection,
  type UIEventStateContext,
  runUserDeletion,
} from '@labre/std';
import {
  type BaseTool,
  GfxBlockElementModel,
  GfxControllerIdentifier,
  type GfxPrimitiveElementModel,
  isGfxGroupCompatibleModel,
  type ToolOptions,
  type ToolType,
} from '@labre/std/gfx';

import { PageKeyboardManager } from '../keyboard/keyboard-manager.js';
import { type ArrowKey, routeArrowKey } from './arrow-key-routing.js';
import {
  ROOT_MINDMAP_SEED_NEW_NODE,
  ROOT_TOAST_ZOOM_TO_SELECTION,
} from '../translations.js';
import type { EdgelessRootBlockComponent } from './edgeless-root-block.js';
import {
  DEFAULT_NOTE_CHILD_FLAVOUR,
  DEFAULT_NOTE_CHILD_TYPE,
} from './utils/consts.js';
import { deleteElements } from './utils/crud.js';
import { isCanvasElement } from './utils/query.js';

export class EdgelessPageKeyboardManager extends PageKeyboardManager {
  get gfx() {
    return this.std.get(GfxControllerIdentifier);
  }

  get slots() {
    return this.std.get(EdgelessLegacySlotIdentifier);
  }

  get std() {
    return this.rootComponent.std;
  }

  /**
   * The framework sub-menu the toolbar has open, when it has one open.
   *
   * Asked of the widget rather than of a service because the popover is not a
   * tool: it is a transient element the toolbar parks in `activePopper`, and
   * only the generic command menu answers to the keys below — a colour picker
   * or a note sub-menu sitting in the same slot keeps its own behaviour.
   */
  private get _seniorMenu(): EdgelessCommandMenu | null {
    // A keystroke aimed at a canvas text editor belongs to that editor, open
    // menu or not — the same condition the shape cycling below already has.
    if (this.rootComponent.service.selection.editing) return null;
    const element = this._toolbar?.activePopper?.element;
    return element instanceof EdgelessCommandMenu ? element : null;
  }

  private get _toolbar(): EdgelessToolbarWidget | undefined {
    return this.rootComponent.widgetComponents[EDGELESS_TOOLBAR_WIDGET] as
      | EdgelessToolbarWidget
      | undefined;
  }

  constructor(override rootComponent: EdgelessRootBlockComponent) {
    super(rootComponent);
    this.rootComponent.bindHotKey(
      {
        v: () => {
          this._setEdgelessTool(DefaultTool);
        },
        t: () => {
          this._setEdgelessTool(TextTool);
        },
        c: () => {
          const editPropsStore = this.std.get(EditPropsStore);

          let mode: ConnectorMode;
          if (
            this.gfx.tool.currentToolName$.peek() === ConnectorTool.toolName
          ) {
            mode = this.gfx.tool.get(ConnectorTool).getNextMode();
            editPropsStore.recordLastProps('connector', { mode });
          } else {
            mode = editPropsStore.lastProps$.peek().connector.mode;
          }

          this._setEdgelessTool(ConnectorTool, { mode });
        },
        h: () => {
          this._setEdgelessTool(PanTool, {
            panning: false,
          });
        },
        n: () => {
          this._setEdgelessTool(NoteTool, {
            childFlavour: DEFAULT_NOTE_CHILD_FLAVOUR,
            childType: DEFAULT_NOTE_CHILD_TYPE,
            // The overlay's placeholder caption — rendered by
            // `@labre/affine-gfx-note`'s `NoteTool`, so resolved through the
            // shared "Text" wording rather than the raw `DEFAULT_NOTE_TIP`
            // literal.
            tip: translateKey(this.std, ...BLOCK_NAME_TEXT),
          });
        },
        p: () => {
          this._setEdgelessTool(BrushTool);
        },
        'Shift-p': () => {
          this._setEdgelessTool(HighlighterTool);
        },
        e: () => {
          this._setEdgelessTool(EraserTool);
        },
        k: () => {
          if (this.rootComponent.service.locked) return;
          const { selection } = rootComponent.service;

          if (
            selection.selectedElements.length === 1 &&
            selection.firstElement instanceof GfxBlockElementModel &&
            matchModels(selection.firstElement as GfxBlockElementModel, [
              NoteBlockModel,
            ])
          ) {
            this.slots.toggleNoteSlicer.next();
          }
        },
        f: () => {
          if (this.rootComponent.service.locked) return;
          // `createFrameOnSelected` reaches `store.addBlock`, which throws on
          // readonly; `_setEdgelessTool` below is guarded too, but the branch
          // taken depends on the selection, so refuse the whole gesture here.
          if (this.rootComponent.store.readonly) return;
          if (
            this.rootComponent.service.selection.selectedElements.length !==
              0 &&
            !this.rootComponent.service.selection.editing
          ) {
            const frame = rootComponent.service.frame.createFrameOnSelected();
            if (!frame) return;
            this.rootComponent.std
              .getOptional(TelemetryProvider)
              ?.track('CanvasElementAdded', {
                control: 'shortcut',
                page: 'whiteboard editor',
                module: 'toolbar',
                segment: 'toolbar',
                type: 'frame',
              });
            rootComponent.surface.fitToViewport(Bound.deserialize(frame.xywh));
          } else if (!this.rootComponent.service.selection.editing) {
            this._setEdgelessTool(FrameTool);
          }
        },
        '-': () => {
          if (this.rootComponent.service.locked) return;
          const { selectedElements: elements } =
            rootComponent.service.selection;
          if (
            !rootComponent.service.selection.editing &&
            elements.length === 1 &&
            isNoteBlock(elements[0])
          ) {
            this.slots.toggleNoteSlicer.next();
          }
        },
        '@': ctx => {
          const std = this.rootComponent.std;
          if (
            std.selection.getGroup('note').length > 0 ||
            std.selection.find(TextSelection) ||
            Boolean(std.selection.find(SurfaceSelection)?.editing)
          ) {
            return;
          }
          const [_, { insertedLinkType }] = std.command.exec(
            insertLinkByQuickSearchCommand
          );
          // No picker in this host: the key stays with the browser.
          if (!insertedLinkType) return;
          // The picker may hold the focus by now: the browser would type the
          // "@" in its search field, where it matches no page.
          ctx.get('defaultState').event.preventDefault();

          insertedLinkType
            .then(type => {
              const flavour = type?.flavour;
              if (!flavour) return;

              rootComponent.std
                .getOptional(TelemetryProvider)
                ?.track('CanvasElementAdded', {
                  control: 'shortcut',
                  page: 'whiteboard editor',
                  module: 'toolbar',
                  segment: 'toolbar',
                  type: flavour.split(':')[1],
                });
            })
            .catch(console.error);
        },
        'Shift-s': () => {
          // Over an open senior menu the very same keystroke steps backwards
          // through the artefacts it offers — the shape tool's "previous
          // variant", applied to the row a framework opened. With an artefact
          // armed the menu walks the TOOL instead, so the ghost moves with the
          // highlight.
          const menu = this._seniorMenu;
          if (menu) {
            menu.cycle(-1);
            return;
          }
          if (this.rootComponent.service.locked) return;
          // The same walk with no menu open: the framework's row is what the
          // armed artefact belongs to, whether or not it is on screen.
          if (
            !this.rootComponent.service.selection.editing &&
            cycleArmedArtefact(rootComponent.gfx, -1)
          ) {
            return;
          }
          const controller = rootComponent.gfx.tool.currentTool$.peek();
          if (
            this.rootComponent.service.selection.editing ||
            !(controller instanceof ShapeTool)
          ) {
            return;
          }
          this._setEdgelessTool(ShapeTool, {
            shapeName: controller.cycleShapeName('prev'),
          });

          controller.createOverlay();
        },
        'Mod-g': ctx => {
          if (this.rootComponent.service.locked) return;
          if (
            this.rootComponent.service.selection.selectedElements.length > 1 &&
            !this.rootComponent.service.selection.editing
          ) {
            ctx.get('keyboardState').event.preventDefault();
            rootComponent.std.command.exec(createGroupFromSelectedCommand);
          }
        },
        'Shift-Mod-g': ctx => {
          if (this.rootComponent.service.locked) return;
          const { selection } = this.rootComponent.service;
          if (
            selection.selectedElements.length === 1 &&
            selection.firstElement instanceof GroupElementModel &&
            !selection.firstElement.isLocked()
          ) {
            ctx.get('keyboardState').event.preventDefault();
            rootComponent.std.command.exec(ungroupCommand, {
              group: selection.firstElement,
            });
          }
        },
        'Mod-a': ctx => {
          if (this.rootComponent.service.locked) return;
          if (this.rootComponent.service.selection.editing) {
            return;
          }

          ctx.get('defaultState').event.preventDefault();
          const { service } = this.rootComponent;
          this.rootComponent.service.selection.set({
            elements: [
              ...service.blocks
                .filter(
                  block =>
                    block.group === null &&
                    !(
                      matchModels(block, [NoteBlockModel]) &&
                      block.props.displayMode === NoteDisplayMode.DocOnly
                    )
                )
                .map(block => block.id),
              ...service.elements
                .filter(el => el.group === null)
                .map(el => el.id),
            ],
            editing: false,
          });
        },
        'Mod--': ctx => {
          ctx.get('defaultState').event.preventDefault();
          this.rootComponent.service.setZoomByAction('out');
        },
        'Alt-0': ctx => {
          ctx.get('defaultState').event.preventDefault();
          this.rootComponent.service.setZoomByAction('reset');
        },
        'Alt-1': ctx => {
          ctx.get('defaultState').event.preventDefault();
          this.rootComponent.service.setZoomByAction('fit');
        },
        'Alt-2': ctx => {
          ctx.get('defaultState').event.preventDefault();
          if (this.rootComponent.service.locked) return;

          const selectedElements = this.gfx.selection.selectedElements;

          if (selectedElements.length === 0) {
            return;
          }

          const bound = getCommonBound(selectedElements);
          if (bound === null) {
            return;
          }

          toast(
            this.rootComponent.host,
            translateKey(this.std, ...ROOT_TOAST_ZOOM_TO_SELECTION)
          );

          this.gfx.viewport.setViewportByBound(
            bound,
            [0.12, 0.12, 0.12, 0.12],
            true
          );
        },
        'Mod-=': ctx => {
          ctx.get('defaultState').event.preventDefault();
          this.rootComponent.service.setZoomByAction('in');
        },
        Backspace: () => {
          this._delete();
        },
        Delete: () => {
          this._delete();
        },
        'Control-d': () => {
          if (!IS_MAC) return;
          this._delete();
        },
        Escape: () => {
          if (!this.rootComponent.service.selection.empty) {
            rootComponent.selection.clear();
          }
        },

        // The arrows move the selection whatever the toolbar shows; Alt+←/→
        // walks the open sub-menu, or the toolbar when none is open
        // (`arrow-key-routing.ts`).
        ArrowUp: ctx => this._arrow(ctx, 'ArrowUp'),
        ArrowDown: ctx => this._arrow(ctx, 'ArrowDown'),
        ArrowLeft: ctx => this._arrow(ctx, 'ArrowLeft'),
        ArrowRight: ctx => this._arrow(ctx, 'ArrowRight'),
        'Shift-ArrowUp': ctx => this._arrow(ctx, 'ArrowUp'),
        'Shift-ArrowDown': ctx => this._arrow(ctx, 'ArrowDown'),
        'Shift-ArrowLeft': ctx => this._arrow(ctx, 'ArrowLeft'),
        'Shift-ArrowRight': ctx => this._arrow(ctx, 'ArrowRight'),
        'Alt-ArrowLeft': ctx => this._arrow(ctx, 'ArrowLeft'),
        'Alt-ArrowRight': ctx => this._arrow(ctx, 'ArrowRight'),

        Enter: ctx => {
          // A highlighted sub-menu button consumes Enter; with nothing
          // highlighted the menu takes nothing and the canvas keeps its own.
          if (this._seniorMenu?.activate()) return;
          // Then a highlighted toolbar button (Alt+←/→ with no sub-menu open).
          if (
            !rootComponent.service.selection.editing &&
            this._toolbar?.activateHighlight()
          ) {
            return;
          }

          const { service } = rootComponent;
          const selection = service.selection;
          const elements = selection.selectedElements;
          const onlyOne = elements.length === 1;

          if (onlyOne) {
            const element = elements[0];
            const id = element.id;

            if (element.isLocked()) return;

            if (element instanceof ConnectorElementModel) {
              // The label is open: the key is its text's, a line break.
              if (selection.editing) return;

              selection.set({
                elements: [id],
                editing: true,
              });
              requestAnimationFrame(() => {
                mountConnectorLabelEditor(element, rootComponent);
              });
              return;
            }

            if (element instanceof EdgelessTextBlockModel) {
              selection.set({
                elements: [id],
                editing: true,
              });
              const textBlock = rootComponent.host.view.getBlock(id);
              if (textBlock instanceof EdgelessTextBlockComponent) {
                textBlock.tryFocusEnd();
                // The text now has the focus: the browser would break its last
                // line with the key that only opens it.
                ctx.get('defaultState').event.preventDefault();
              }

              return;
            }
          }

          if (!isSingleMindMapNode(elements)) {
            return;
          }
          // `mindmap.addNode` writes through a raw `transact`.
          if (rootComponent.store.readonly) return;

          const mindmap = elements[0].group as MindmapElementModel;
          const currentNode = mindmap.getNode(elements[0].id)!;
          const node = mindmap.getNode(elements[0].id)!;
          const parent = mindmap.getParentNode(node.id) ?? node;
          const id = mindmap.addNode(parent.id, currentNode.id, 'after', {
            text: translateKey(this.std, ...ROOT_MINDMAP_SEED_NEW_NODE),
          });
          const target = service.crud.getElementById(id) as ShapeElementModel;

          requestAnimationFrame(() => {
            mountShapeTextEditor(target, rootComponent);

            if (isElementOutsideViewport(service.viewport, target, [20, 20])) {
              const { elementBound } = target;

              service.viewport.smoothTranslate(
                elementBound.x + elementBound.w / 2,
                elementBound.y + elementBound.h / 2
              );
            }
          });
        },
        // Shift+Tab leaves the editor backwards, the browser's way: the host is
        // the editor's first stop, so its previous one is outside. Returning
        // true keeps it from the root's `fallbackKeymap`, which swallowed it.
        // A text being edited and a mind map node keep it, as before (#679,
        // ADR 0054).
        'Shift-Tab': ctx => {
          const selection = rootComponent.service.selection;
          if (selection.editing) return false;
          if (ctx.get('defaultState').event.target !== this.std.host) {
            return false;
          }
          return !isSingleMindMapNode(selection.selectedElements);
        },
        Tab: ctx => {
          const { service } = rootComponent;
          const selection = service.selection;
          const elements = selection.selectedElements;
          const mindMapNode = isSingleMindMapNode(elements);

          const event = ctx.get('defaultState').event;
          event.preventDefault();
          // On the canvas itself — the focus on the editor host, no text being
          // edited, no mind map node waiting for a sibling — Tab takes the
          // keyboard to the toolbar by moving the focus there: the browser's
          // next stop would be the text of the first note on the canvas
          // (#679, ADR 0054). With no row to go to (presentation, readonly),
          // or from a pane's field, it stays swallowed, as before.
          const onCanvas = event.target === this.std.host;
          if (!mindMapNode && !selection.editing) {
            if (onCanvas) this._toolbar?.focusRow();
            return true;
          }

          if (!mindMapNode) return false;
          // Same raw-`transact` path as Enter's `addNode`.
          if (rootComponent.store.readonly) return false;

          const mindmap = elements[0].group as MindmapElementModel;
          if (mindmap.isLocked()) return false;

          const node = mindmap.getNode(elements[0].id)!;
          const id = mindmap.addNode(node.id, undefined, 'after', {
            text: translateKey(this.std, ...ROOT_MINDMAP_SEED_NEW_NODE),
          });
          const target = service.crud.getElementById(id) as ShapeElementModel;

          if (node.detail.collapsed) {
            mindmap.toggleCollapse(node, { layout: true });
          }

          requestAnimationFrame(() => {
            mountShapeTextEditor(target, rootComponent);

            if (isElementOutsideViewport(service.viewport, target, [20, 20])) {
              const { elementBound } = target;

              service.viewport.smoothTranslate(
                elementBound.x + elementBound.w / 2,
                elementBound.y + elementBound.h / 2
              );
            }
          });
          return false;
        },
      },
      {
        global: true,
      }
    );

    this._bindToggleHand();
  }

  private _bindToggleHand() {
    this.rootComponent.handleEvent(
      'keyDown',
      ctx => {
        const event = ctx.get('keyboardState').raw;
        const gfx = this.rootComponent.gfx;
        const selection = gfx.selection;

        if (event.code === 'Space' && !event.repeat) {
          this._space(event);
        } else if (
          !selection.editing &&
          // the key might be `Unidentified` according to mdn
          event.key?.length === 1 &&
          !event.shiftKey &&
          !event.ctrlKey &&
          !event.altKey &&
          !event.metaKey
        ) {
          const elements = selection.selectedElements;
          const doc = this.rootComponent.store;

          // Raw `transact` on a surface element: readonly-guarded here, since
          // the store itself does not guard transactions.
          if (isSingleMindMapNode(elements) && !doc.readonly) {
            const target = gfx.getElementById(
              elements[0].id
            ) as ShapeElementModel;
            if (target.text) {
              doc.transact(() => {
                target.text!.delete(0, target.text!.length);
                target.text!.insert(0, event.key);
              });
            }
            mountShapeTextEditor(target, this.rootComponent);
            return true;
          }
        }

        return false;
      },
      { global: true }
    );
    this.rootComponent.handleEvent(
      'keyUp',
      ctx => {
        const event = ctx.get('keyboardState').raw;
        if (event.code === 'Space' && !event.repeat) {
          this._space(event);
        }
        return false;
      },
      { global: true }
    );
  }

  private _arrow(ctx: UIEventStateContext, key: ArrowKey) {
    const event = ctx.get('keyboardState').raw;
    const route = routeArrowKey({
      key,
      alt: event.altKey,
      shift: event.shiftKey,
      editing: this.rootComponent.service.selection.editing,
      menuOpen: this._seniorMenu !== null,
    });
    switch (route.kind) {
      case 'move':
        // Back on the canvas: a toolbar highlight left standing would take
        // the next Enter.
        this._toolbar?.clearHighlight();
        this._move(route.key, route.shift);
        return;
      case 'menu':
        // Alt+← is the browser's Back on Windows and Linux.
        event.preventDefault();
        this._seniorMenu?.cycle(route.dir);
        return;
      case 'toolbar':
        // No row to walk (presentation, readonly): the browser keeps it.
        if (this._toolbar?.walkHighlight(route.dir)) event.preventDefault();
        return;
      case 'none':
        return;
    }
  }

  private _delete() {
    const edgeless = this.rootComponent;

    // Deletion bypasses the store's block CRUD for canvas elements
    // (`surface.deleteElement` is a raw `transact`).
    if (edgeless.store.readonly) return;
    if (edgeless.service.locked) return;
    if (edgeless.service.selection.editing) {
      return;
    }

    const selectedElements = edgeless.service.selection.selectedElements;
    if (selectedElements.some(e => e.isLocked())) return;

    if (isSingleMindMapNode(selectedElements)) {
      const node = selectedElements[0];
      const mindmap = node.group as MindmapElementModel;
      const focusNode =
        mindmap.getSiblingNode(node.id, 'prev') ??
        mindmap.getSiblingNode(node.id, 'next') ??
        mindmap.getParentNode(node.id);

      if (focusNode) {
        edgeless.service.selection.set({
          elements: [focusNode.element.id],
          editing: false,
        });
      }

      runUserDeletion(edgeless.std, () =>
        deleteElements(edgeless, selectedElements)
      );
    } else {
      runUserDeletion(edgeless.std, () =>
        deleteElements(edgeless, selectedElements)
      );
      edgeless.service.selection.clear();
    }
  }

  private _move(key: string, shift = false) {
    const edgeless = this.rootComponent;

    if (edgeless.service.locked) return;
    if (edgeless.service.selection.editing) return;

    const { selectedElements } = edgeless.service.selection;
    const inc = shift ? 10 : 1;
    const mindmapNodes = selectedElements.filter(
      el => el.group instanceof MindmapElementModel
    );

    if (mindmapNodes.length > 0) {
      const node = mindmapNodes[0];
      const mindmap = node.group as MindmapElementModel;
      const nodeDirection = mindmap.getLayoutDir(node.id);
      let targetNode: GfxPrimitiveElementModel | null = null;

      switch (key) {
        case 'ArrowUp':
        case 'ArrowDown':
          targetNode =
            mindmap.getSiblingNode(
              node.id,
              key === 'ArrowDown' ? 'next' : 'prev',
              nodeDirection === LayoutType.RIGHT
                ? 'right'
                : nodeDirection === LayoutType.LEFT
                  ? 'left'
                  : undefined
            )?.element ?? null;
          break;
        case 'ArrowLeft':
          targetNode =
            nodeDirection === LayoutType.RIGHT
              ? (mindmap.getParentNode(node.id)?.element ?? null)
              : (mindmap.getChildNodes(node.id, 'left')[0]?.element ?? null);

          break;
        case 'ArrowRight':
          targetNode =
            nodeDirection === LayoutType.RIGHT ||
            nodeDirection === LayoutType.BALANCE
              ? (mindmap.getChildNodes(node.id, 'right')[0]?.element ?? null)
              : (mindmap.getParentNode(node.id)?.element ?? null);
          break;
      }

      if (targetNode) {
        edgeless.service.selection.set({
          elements: [targetNode.id],
          editing: false,
        });

        if (
          isElementOutsideViewport(
            edgeless.service.viewport,
            targetNode,
            [90, 20]
          )
        ) {
          const [dx, dy] = getNearestTranslation(
            edgeless.service.viewport,
            targetNode,
            [100, 20]
          );

          edgeless.service.viewport.smoothTranslate(
            edgeless.service.viewport.centerX - dx,
            edgeless.service.viewport.centerY + dy
          );
        }
      }

      return;
    }

    // After the mindmap branch: arrow-key NAVIGATION stays available on a
    // readonly board, moving elements (raw field writes) does not.
    if (edgeless.store.readonly) return;
    if (selectedElements.some(e => e.isLocked())) return;

    const movedElements = new Set([
      ...selectedElements,
      ...selectedElements
        .map(el => (isGfxGroupCompatibleModel(el) ? el.descendantElements : []))
        .flat(),
    ]);

    movedElements.forEach(element => {
      edgeless.gfx.view.get(element)?.beforeTransform?.();
      const bound = Bound.deserialize(element.xywh).clone();

      switch (key) {
        case 'ArrowUp':
          bound.y -= inc;
          break;
        case 'ArrowLeft':
          bound.x -= inc;
          break;
        case 'ArrowRight':
          bound.x += inc;
          break;
        case 'ArrowDown':
          bound.y += inc;
          break;
      }

      if (isCanvasElement(element)) {
        if (element instanceof ConnectorElementModel) {
          element.moveTo(bound);
        }
        element['xywh'] = bound.serialize();
      } else {
        element['xywh'] = bound.serialize();
      }
    });
  }

  private _setEdgelessTool<T extends BaseTool>(
    toolType: ToolType<T>,
    ...options: [options?: ToolOptions<T>, ignoreActiveState?: boolean]
  ) {
    // No readonly guard here: `gfx.tool.setTool` below is the bottleneck and
    // carries `READONLY_SAFE_TOOLS` for every entry point, including the ones
    // that never come through this manager (`s` is bound by
    // `shape-draggable.ts` straight onto the toolbar mixin).
    const ignoreActiveState =
      typeof options === 'boolean'
        ? options[0]
        : options[1] === undefined
          ? false
          : options[1];

    // when editing, should not update mouse mode by shortcut
    if (!ignoreActiveState && this.rootComponent.gfx.selection.editing) {
      return;
    }

    this.rootComponent.gfx.tool.setTool(
      toolType,
      options[0] !== undefined && typeof options[0] !== 'boolean'
        ? options[0]
        : undefined
    );
  }

  private _space(event: KeyboardEvent) {
    /*
    Call this function with a check for !event.repeat to consider only the first keydown (not repeat). This way, you can use onPressSpaceBar in a tool to determine if the space bar is pressed or not.
  */

    const edgeless = this.rootComponent;
    const selection = edgeless.service.selection;
    const currentTool = edgeless.gfx.tool.currentTool$.peek()!;
    const currentSel = selection.surfaceSelections;
    const isKeyDown = event.type === 'keydown';

    if (edgeless.gfx.tool.dragging$.peek()) {
      return; // Don't do anything if currently dragging
    }

    const revertToPrevTool = (ev: KeyboardEvent) => {
      if (ev.code === 'Space') {
        const toolConstructor = currentTool.constructor as typeof DefaultTool;
        let finalOptions = currentTool?.activatedOption;

        // Handle frameNavigator (PresentTool) restoration after space pan
        if (currentTool.toolName === 'frameNavigator') {
          finalOptions = {
            ...currentTool?.activatedOption,
            restoredAfterPan: true,
          } as PresentToolOption;
        }

        this._setEdgelessTool(toolConstructor, finalOptions);
        selection.set(currentSel);
        document.removeEventListener('keyup', revertToPrevTool, false);
      }
    };

    if (isKeyDown) {
      if (
        currentTool.toolName === 'pan' ||
        (currentTool.toolName === 'default' && selection.editing)
      ) {
        return;
      }

      // If in presentation mode, disable black background during space drag
      if (currentTool.toolName === 'frameNavigator') {
        this.slots.navigatorSettingUpdated.next({
          blackBackground: false,
        });
      }

      this._setEdgelessTool(PanTool, { panning: false });

      this.std.event.disposables.addFromEvent(
        document,
        'keyup',
        revertToPrevTool
      );
    }
  }
}
