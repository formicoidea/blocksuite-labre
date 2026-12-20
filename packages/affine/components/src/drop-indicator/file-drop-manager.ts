import { NoteBlockModel } from '@labre/affine-model';
import { pageDropVerdict } from '@labre/affine-shared/services';
import {
  calcDropTarget,
  type DropTarget,
  getClosestBlockComponentByPoint,
  isInsidePageEditor,
  matchModels,
} from '@labre/affine-shared/utils';
import { typeUntypedImages } from '@labre/affine-shared/untyped-images';
import { createIdentifier } from '@labre/global/di';
import type { IVec } from '@labre/global/gfx';
import { Bound, getCommonBound, Point } from '@labre/global/gfx';
import {
  type BlockComponent,
  type BlockStdScope,
  type EditorHost,
  LifeCycleWatcher,
} from '@labre/std';
import {
  GfxBlockElementModel,
  GfxControllerIdentifier,
  SurfaceBlockModel,
} from '@labre/std/gfx';
import type { BlockModel, ExtensionType } from '@labre/store';
import { computed, signal } from '@preact/signals-core';
import throttle from 'lodash-es/throttle';

import { DropIndicator } from './drop-indicator';

export type DropProps = {
  std: BlockStdScope;
  files: File[];
  targetModel: BlockModel | null;
  placement: 'before' | 'after';
  point: IVec;
};

export type FileDropOptions = {
  flavour: string;
  /**
   * Which dropped files the option takes. It is offered only those, among
   * the files no option took before it, and the drop goes on with the rest:
   * one drop of an image and a PDF lands both (#887). Absent, the option is
   * offered every file left, and taking them ends the drop.
   */
  accept?: (file: File) => boolean;
  /**
   * `false` leaves the files to the next option. `true` takes them; so do
   * the ids of the blocks placed for them, and the next option's files then
   * land beside those: after them in the page, to their right on the canvas.
   */
  onDrop?: (props: DropProps) => boolean | Promise<string[]>;
};

/** Between two groups of one drop on the canvas, as within a group. */
const GROUP_GAP = 32;

/**
 * Handles resources from outside.
 * Uses `drag over` to handle it.
 */
export class FileDropExtension extends LifeCycleWatcher {
  static override readonly key = 'FileDropExtension';

  indicator: DropIndicator = new DropIndicator();

  dragging$ = signal(false);

  point$ = signal<Point | null>(null);

  private _disableIndicator = false;

  closestElement$ = signal<BlockComponent | null>(null);

  dropTarget$ = computed<DropTarget | null>(() => {
    let target = null;
    const element = this.closestElement$.value;
    if (!element) return target;

    const model = element.model;
    const parent = this.std.store.getParent(model);

    if (!matchModels(parent, [SurfaceBlockModel])) {
      const point = this.point$.value;
      target = point && calcDropTarget(point, model, element);
    }

    return target;
  });

  getDropTargetModel(model: BlockModel | null) {
    // Existed or In Edgeless
    if (model || !isInsidePageEditor(this.editorHost)) return model;

    const rootModel = this.doc.root;
    if (!rootModel) return null;

    let lastNote = rootModel.children[rootModel.children.length - 1];
    if (!lastNote || !matchModels(lastNote, [NoteBlockModel])) {
      const newNoteId = this.doc.addBlock('affine:note', {}, rootModel.id);
      const newNote = this.doc.getBlock(newNoteId)?.model;
      if (!newNote) return null;
      lastNote = newNote;
    }

    const lastItem = lastNote.children[lastNote.children.length - 1];
    if (lastItem) {
      model = lastItem;
    } else {
      const newParagraphId = this.doc.addBlock(
        'affine:paragraph',
        {},
        lastNote,
        0
      );
      model = this.doc.getBlock(newParagraphId)?.model ?? null;
    }

    return model;
  }

  shouldIgnoreEvent = (event: DragEvent, shouldCheckFiles?: boolean) => {
    const dataTransfer = event.dataTransfer;
    if (!dataTransfer) return true;

    const effectAllowed = dataTransfer.effectAllowed;
    if (effectAllowed === 'none') return true;

    if (!shouldCheckFiles) return false;

    const droppedFiles = dataTransfer.files;
    if (!droppedFiles || !droppedFiles.length) return true;

    return false;
  };

  updatePoint = (event: DragEvent) => {
    const { clientX, clientY } = event;
    const oldPoint = this.point$.peek();

    if (
      oldPoint &&
      Math.round(oldPoint.x) === Math.round(clientX) &&
      Math.round(oldPoint.y) === Math.round(clientY)
    )
      return;

    this.point$.value = new Point(clientX, clientY);
  };

  onDragLeave = () => {
    this.point$.value = null;
  };

  onDragOver = (event: DragEvent) => {
    // A page the host refuses here (`PageDropProvider`): no drop line, and
    // no preventDefault, so the browser shows its no-drop cursor and never
    // fires the drop.
    const verdict = pageDropVerdict(this.std, event.dataTransfer);
    if (verdict === 'refuse') {
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
      this.onDragLeave();
      return;
    }

    // A read-only document takes no drop (#888): no drop line, and a
    // no-drop cursor. The drag over is still cancelled, with an effect of
    // 'none', so the browser neither fires the drop nor opens a dropped
    // file in the tab, its default when no page handles the drag.
    if (this.std.store.readonly) {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'none';
      this.onDragLeave();
      return;
    }

    event.preventDefault();
    // The host's drag allows 'move' only: say so, or the drop never fires.
    if (verdict === 'accept' && event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }

    if (this.shouldIgnoreEvent(event)) return;

    this.updatePoint(event);
  };

  onDrop = (event: DragEvent) => {
    event.preventDefault();

    if (this.shouldIgnoreEvent(event, true)) return;

    this.updatePoint(event);
  };

  /**
   * Offers the dropped files to the options in registration order, each the
   * files it accepts, one group after the other: a group waits for the
   * blocks of the one before, so it lands beside them, in an order that does
   * not depend on which upload ends first (#887).
   */
  private async _offer(props: DropProps) {
    const { std } = props;
    let remaining = props.files;
    let next = props;
    let placedBound: Bound | null = null;

    for (const ext of std.provider
      .getAll(FileDropConfigExtensionIdentifier)
      .values()) {
      // Every await leaves room for the store to turn readonly.
      if (std.store.readonly || std.store.disposed) return;
      if (!ext.onDrop) continue;

      const files = ext.accept ? remaining.filter(ext.accept) : remaining;
      if (!files.length) continue;

      const taken = ext.onDrop({ ...next, files });
      if (!taken) continue;
      remaining = remaining.filter(file => !files.includes(file));

      const ids = taken === true ? [] : await taken.catch(this._logDropError);
      if (ids.length && !std.store.readonly && !std.store.disposed) {
        const target = next.targetModel;
        if (target && !matchModels(target, [SurfaceBlockModel])) {
          const last = this.doc.getBlock(ids.at(-1)!)?.model;
          if (last) next = { ...next, targetModel: last, placement: 'after' };
        } else {
          placedBound = this._placeBeside(ids, placedBound);
        }
      }
      if (!remaining.length) return;
    }
  }

  private readonly _logDropError = (error: unknown): string[] => {
    console.error(error);
    return [];
  };

  /**
   * Moves the canvas blocks `ids` to the right of `beside`, when there is
   * one: each group is laid out around the drop point on its own. Answers
   * the bound of everything placed so far.
   */
  private _placeBeside(ids: string[], beside: Bound | null): Bound | null {
    const gfx = this.std.get(GfxControllerIdentifier);
    const models = ids
      .map(id => gfx.getElementById(id))
      .filter(model => model instanceof GfxBlockElementModel);
    const bound = getCommonBound(models.map(model => model.elementBound));
    if (!bound || !beside) return bound ?? beside;

    // ponytail: placed, then moved: a second write, so a second undo step and
    // the last group alone selected. Lay a group out beside the previous one
    // directly (a point or a bound in `DropProps`) if that shows.
    const dx = beside.maxX + GROUP_GAP - bound.x;
    this.doc.transact(() => {
      models.forEach(model => {
        this.doc.updateBlock(model, {
          xywh: model.elementBound.moveDelta(dx, 0).serialize(),
        });
      });
    });
    return beside.unite(bound.moveDelta(dx, 0));
  }

  get doc() {
    return this.std.store;
  }

  get editorHost(): EditorHost {
    return this.std.host;
  }

  override unmounted(): void {
    super.unmounted();
    this.indicator.remove();
  }

  override mounted() {
    super.mounted();
    const std = this.std;

    std.host.ownerDocument.body.append(this.indicator);

    std.event.disposables.add(
      this.point$.subscribe(
        throttle(
          value => {
            if (!value) {
              this.closestElement$.value = null;
              return;
            }

            const element = getClosestBlockComponentByPoint(value);
            if (!element) {
              return;
            }

            if (element === this.closestElement$.value) {
              return;
            }

            this.closestElement$.value = element;
          },
          144,
          { leading: true, trailing: true }
        )
      )
    );

    std.event.disposables.add(
      this.dropTarget$.subscribe(target => {
        this.indicator.rect = this._disableIndicator
          ? null
          : (target?.rect ?? null);
      })
    );

    std.event.disposables.add(
      std.event.add('nativeDragStart', () => {
        this.dragging$.value = true;
      })
    );
    std.event.disposables.add(
      std.event.add('nativeDragEnd', () => {
        this.dragging$.value = false;
      })
    );
    std.event.disposables.add(
      std.dnd.monitor({
        onDragStart: () => {
          this._disableIndicator = true;
        },
        onDrop: () => {
          this._disableIndicator = false;
        },
      })
    );

    std.event.disposables.add(
      std.event.add('nativeDragOver', context => {
        const event = context.get('dndState').raw;

        if (this.dragging$.peek()) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }

        this.onDragOver(event);
      })
    );
    std.event.disposables.add(
      std.event.add('nativeDragLeave', () => {
        this.onDragLeave();
      })
    );
    std.event.disposables.add(
      std.event.add('nativeDrop', context => {
        const event = context.get('dndState').raw;
        // Before anything else: picking the target below may add a note and
        // a paragraph to host the files (#888). Cancelled, so a drop that
        // fires anyway does not open the file in the tab.
        if (this.std.store.readonly) {
          event.preventDefault();
          this.onDragLeave();
          return;
        }
        const { x, y, dataTransfer } = event;
        const droppedFiles = dataTransfer?.files;

        if (!droppedFiles || !droppedFiles.length) {
          this.onDragLeave();
          return;
        }

        this.onDrop(event);

        const target = this.dropTarget$.peek();
        const std = this.std;
        const targetModel = this.getDropTargetModel(
          target?.modelState.model ?? null
        );
        const placement = target?.placement === 'before' ? 'before' : 'after';
        this.onDragLeave();

        // Typed before any option sees them: the options route on `file.type`,
        // and an untyped photo went to the attachment option (#853). The
        // target is read above, while the drop line still points at it.
        typeUntypedImages([...droppedFiles])
          .then(files =>
            this._offer({ std, files, targetModel, placement, point: [x, y] })
          )
          .catch(console.error);
      })
    );
  }
}

const FileDropConfigExtensionIdentifier = createIdentifier<FileDropOptions>(
  'FileDropConfigExtension'
);

export const FileDropConfigExtension = (
  options: FileDropOptions
): ExtensionType => {
  const identifier = FileDropConfigExtensionIdentifier(options.flavour);
  return {
    setup: di => {
      di.addImpl(identifier, () => options);
    },
  };
};
