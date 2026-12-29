import {
  applyCreationLayer,
  autoResizeElementsCommand,
  replaceCanvasBlock,
} from '@labre/affine-block-surface';
import { toast } from '@labre/affine-components/toast';
import {
  type AttachmentBlockProps,
  type ImageBlockModel,
  type ImageBlockProps,
  ImageBlockSchema,
} from '@labre/affine-model';
import {
  EMBED_CARD_HEIGHT,
  EMBED_CARD_WIDTH,
} from '@labre/affine-shared/consts';
import {
  FILE_READONLY_MEANWHILE,
  FileSizeLimitProvider,
  NativeClipboardProvider,
  TOAST_DOWNLOAD_IN_PROGRESS,
  TOAST_UPLOAD_SIZE_LIMIT,
  translateKey,
} from '@labre/affine-shared/services';
import {
  convertToPng,
  formatSize,
  getBlockProps,
  isInsidePageEditor,
  readImageSize,
  transformModel,
  withTempBlobData,
} from '@labre/affine-shared/utils';
import { Bound, type IVec, Vec } from '@labre/global/gfx';
import { BlockSelection, type BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { BlockModel } from '@labre/store';

import {
  SURFACE_IMAGE_CARD_HEIGHT,
  SURFACE_IMAGE_CARD_WIDTH,
} from './components/image-block-fallback';
import type { ImageBlockComponent } from './image-block';
import type { ImageEdgelessBlockComponent } from './image-edgeless-block';
import { normalizeImageFiles } from './image-files.js';
import {
  IMAGE_TOAST_COPIED,
  IMAGE_TOAST_DOWNLOAD_FAILED,
  IMAGE_TOAST_DOWNLOADING,
  IMAGE_TOAST_READ_SIZE_FAILED,
} from './translations';

const DEFAULT_ATTACHMENT_NAME = 'affine-attachment';

async function getImageBlob(model: ImageBlockModel) {
  const sourceId = model.props.sourceId$.peek();
  if (!sourceId) return null;

  const doc = model.store;
  let blob = await doc.blobSync.get(sourceId);
  if (!blob) return null;

  if (!blob.type) {
    const buffer = await blob.arrayBuffer();
    const FileType = await import('file-type');
    const fileType = await FileType.fileTypeFromBuffer(buffer);

    blob = new Blob([buffer], { type: fileType?.mime });
  }

  if (!blob.type.startsWith('image/')) return null;

  return blob;
}

export async function refreshData(
  block: ImageBlockComponent | ImageEdgelessBlockComponent
) {
  await block.resourceController.refreshUrlWith();
}

export async function downloadImageBlob(
  block: ImageBlockComponent | ImageEdgelessBlockComponent
) {
  const { host, blobUrl, resourceController, std } = block;

  if (!blobUrl) {
    toast(host, translateKey(std, ...IMAGE_TOAST_DOWNLOAD_FAILED));
    return;
  }

  if (resourceController.state$.peek().downloading) {
    toast(host, translateKey(std, ...TOAST_DOWNLOAD_IN_PROGRESS));
    return;
  }

  resourceController.updateState({ downloading: true });

  toast(host, translateKey(std, ...IMAGE_TOAST_DOWNLOADING));

  const tmpLink = document.createElement('a');
  const event = new MouseEvent('click');
  tmpLink.download = 'image';
  tmpLink.href = blobUrl;
  tmpLink.dispatchEvent(event);
  tmpLink.remove();

  resourceController.updateState({ downloading: false });
}

export async function resetImageSize(
  block: ImageBlockComponent | ImageEdgelessBlockComponent
) {
  const { model } = block;

  const blob = await getImageBlob(model);
  if (!blob) {
    console.error('Failed to get image blob');
    return;
  }

  const imageSize = await readImageSize(blob);
  // Measured: the document may be closed by now (ADR 0057).
  if (block.store.disposed) return;

  const bound = model.elementBound;
  bound.w = imageSize.width;
  bound.h = imageSize.height;

  const xywh = bound.serialize();
  const props: Partial<ImageBlockProps> = { ...imageSize, xywh };

  block.store.updateBlock(model, props);
}

export async function copyImageBlob(
  block: ImageBlockComponent | ImageEdgelessBlockComponent
) {
  const { host, model, std } = block;
  let blob = await getImageBlob(model);
  if (!blob) {
    console.error('Failed to get image blob');
    return;
  }

  let copied = false;

  try {
    // Copies the image as PNG in Electron.
    const copyAsPNG = std.getOptional(NativeClipboardProvider)?.copyAsPNG;
    if (copyAsPNG) {
      copied = await copyAsPNG(await blob.arrayBuffer());
    }

    // The current clipboard only supports the `image/png` image format.
    // The `ClipboardItem.supports('image/svg+xml')` is not currently used,
    // because when pasting, the content is not read correctly.
    //
    // https://developer.mozilla.org/en-US/docs/Web/API/ClipboardItem
    // https://alexharri.com/blog/clipboard
    if (!copied) {
      if (blob.type !== 'image/png') {
        blob = await convertToPng(blob);
        if (!blob) {
          console.error('Failed to convert blob to PNG');
          return;
        }
      }

      if (!globalThis.isSecureContext) {
        console.error(
          'Clipboard API is not available in insecure context',
          blob.type,
          blob
        );
        return;
      }

      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob }),
      ]);
    }

    toast(host, translateKey(std, ...IMAGE_TOAST_COPIED));
  } catch (error) {
    console.error(error);
  }
}

/**
 * Turn the image block into a attachment block.
 */
export async function turnImageIntoCardView(
  block: ImageBlockComponent | ImageEdgelessBlockComponent
) {
  const doc = block.store;
  if (!doc.schema.flavourSchemaMap.has('affine:attachment')) {
    console.error('The attachment flavour is not supported!');
    return;
  }

  const model = block.model;
  const sourceId = model.props.sourceId$.peek();
  const blob = await getImageBlob(model);
  if (model.store.disposed || model.store.readonly) return;
  if (!sourceId || !blob) {
    console.error('Image data not available');
    return;
  }

  const { saveImageData, getAttachmentData } = withTempBlobData();
  saveImageData(sourceId, {
    width: model.props.width,
    height: model.props.height,
  });
  const attachmentConvertData = getAttachmentData(sourceId);
  const attachmentProp: Partial<AttachmentBlockProps> = {
    sourceId,
    name: DEFAULT_ATTACHMENT_NAME,
    size: blob.size,
    type: blob.type,
    caption: model.props.caption,
    ...attachmentConvertData,
  };
  if (model.parent?.flavour === 'affine:surface') {
    // At the picture's corner, at the size of a card, as the file's own « Card
    // view » does on the canvas.
    const bound = Bound.deserialize(model.xywh);
    bound.w = EMBED_CARD_WIDTH.horizontalThin;
    bound.h = EMBED_CARD_HEIGHT.horizontalThin;
    replaceCanvasBlock(block.std, model, 'affine:attachment', {
      ...attachmentProp,
      style: 'horizontalThin',
      xywh: bound.serialize(),
    });
    return;
  }
  transformModel(model, 'affine:attachment', attachmentProp);
}

export function shouldResizeImage(node: Node, target: EventTarget | null) {
  return !!(
    target &&
    target instanceof HTMLElement &&
    node.contains(target) &&
    target.classList.contains('resize')
  );
}

function hasExceeded(
  std: BlockStdScope,
  files: File[],
  maxFileSize = std.get(FileSizeLimitProvider).maxFileSize
) {
  const exceeded = files.some(file => file.size > maxFileSize);

  if (exceeded) {
    const size = formatSize(maxFileSize);
    toast(
      std.host,
      translateKey(std, ...TOAST_UPLOAD_SIZE_LIMIT, { size: size ?? '' })
    );
  }

  return exceeded;
}

async function buildPropsWith(std: BlockStdScope, file: File) {
  const { size } = file;
  const [imageSize, sourceId] = await Promise.all([
    readImageSize(file),
    std.store.blobSync.set(file),
  ]);

  if (!(imageSize.width * imageSize.height)) {
    toast(std.host, translateKey(std, ...IMAGE_TOAST_READ_SIZE_FAILED));
    throw new Error('Failed to read image size');
  }

  return { size, sourceId, ...imageSize } satisfies Partial<ImageBlockProps>;
}

/**
 * One picture from the system file chooser, uploaded to the blob store and
 * measured, for a gesture that writes it itself (ADR 0044). `null` when the
 * file is not an image, is over the size limit or cannot be measured; the
 * user has been told why by a toast.
 */
export async function imageSourceFromFile(
  std: BlockStdScope,
  file: File
): Promise<ImageBlockSource | null> {
  if (!file.type.startsWith('image/')) return null;
  if (hasExceeded(std, [file])) return null;
  return buildPropsWith(std, file).catch(() => null);
}

/** A file that is not a picture, as an attachment holds it. */
export type FileReplacement = {
  sourceId: string;
  name: string;
  type: string;
  size: number;
};

/**
 * A file the system chooser answered to a « Replace », uploaded. `null` over the
 * size limit (said in a toast) or when the upload is refused.
 */
export async function fileSourceFromFile(
  std: BlockStdScope,
  file: File
): Promise<FileReplacement | null> {
  if (hasExceeded(std, [file])) return null;
  try {
    const sourceId = await std.store.blobSync.set(file);
    let { type } = file;
    if (!type) {
      const FileType = await import('file-type');
      const sniffed = await FileType.fileTypeFromBuffer(
        await file.arrayBuffer()
      );
      type = sniffed?.mime ?? '';
    }
    return { sourceId, name: file.name, type, size: file.size };
  } catch {
    return null;
  }
}

/**
 * Whether a document that was awaited can no longer be written: closed (ADR
 * 0057), or read-only, which the person is told.
 */
function lostMeanwhile(std: BlockStdScope): boolean {
  if (std.store.disposed) return true;
  if (!std.store.readonly) return false;
  toast(std.host, translateKey(std, ...FILE_READONLY_MEANWHILE));
  return true;
}

/**
 * Uploads and measures `files`, then hands their props to `write`. Every wait
 * leaves room for the document to be locked or closed, so it is checked before
 * the upload (nothing goes to the host for nothing) and again in the same tick
 * as the write.
 */
async function uploadThenWrite(
  std: BlockStdScope,
  files: File[],
  write: (propsArray: ImageBlockSource[]) => string[]
): Promise<string[]> {
  const images = await normalizeImageFiles(files);
  if (!images.length || lostMeanwhile(std)) return [];
  if (hasExceeded(std, images)) return [];

  const propsArray = await Promise.all(
    images.map(file => buildPropsWith(std, file))
  );
  return lostMeanwhile(std) ? [] : write(propsArray);
}

export async function addSiblingImageBlocks(
  std: BlockStdScope,
  files: File[],
  targetModel: BlockModel,
  placement: 'after' | 'before' = 'after'
) {
  const flavour = ImageBlockSchema.model.flavour;
  return uploadThenWrite(std, files, propsArray =>
    std.store.addSiblingBlocks(
      targetModel,
      propsArray.map(props => ({ ...props, flavour })),
      placement
    )
  );
}

export async function addImageBlocks(
  std: BlockStdScope,
  files: File[],
  parent?: BlockModel | string | null,
  parentIndex?: number
) {
  const flavour = ImageBlockSchema.model.flavour;
  return uploadThenWrite(std, files, propsArray =>
    std.store.addBlocks(
      propsArray.map(blockProps => ({ flavour, blockProps })),
      parent,
      parentIndex
    )
  );
}

export async function addImages(
  std: BlockStdScope,
  files: File[],
  options: {
    point?: IVec;
    maxWidth?: number;
    shouldTransformPoint?: boolean; // determines whether we should use `toModelCoord` to convert the point
  }
): Promise<string[]> {
  return uploadThenWrite(std, files, propsArray =>
    placeImagesOnCanvas(std, propsArray, options)
  );
}

export type ImageBlockSource = Pick<
  Required<ImageBlockProps>,
  'size' | 'sourceId' | 'width' | 'height'
>;

/**
 * Lays image blocks out on the canvas around `options.point` (the viewport's
 * centre without one), in the viewer's active layer, and selects them. Shared
 * by the files path (`addImages`) and the asset path
 * (`addImagesFromAssets`), which only differ in where `sourceId` comes from.
 */
export function placeImagesOnCanvas(
  std: BlockStdScope,
  propsArray: ImageBlockSource[],
  options: {
    point?: IVec;
    maxWidth?: number;
    shouldTransformPoint?: boolean;
  }
): string[] {
  const flavour = ImageBlockSchema.model.flavour;
  const gfx = std.get(GfxControllerIdentifier);
  const isMultiple = propsArray.length > 1;
  const inTopLeft = isMultiple;
  const gap = 32;
  const { point, maxWidth, shouldTransformPoint = true } = options;

  let { x, y } = gfx.viewport.center;
  if (point) {
    if (shouldTransformPoint) {
      [x, y] = gfx.viewport.toModelCoord(...point);
    } else {
      [x, y] = point;
    }
  }

  const xy = [x, y];

  const blocks = propsArray.map((props, i) => {
    // If maxWidth is provided, limit the width of the image to maxWidth
    // Otherwise, use the original width
    if (maxWidth) {
      const p = props.height / props.width;
      props.width = Math.min(props.width, maxWidth);
      props.height = props.width * p;
    }

    const center = Vec.addScalar(xy, i * gap);
    const index = gfx.layer.generateIndex();

    const { width, height } = props;
    const xywh = calcBoundByOrigin(
      center,
      inTopLeft,
      width,
      height
    ).serialize();

    return {
      flavour,
      blockProps: {
        ...props,
        width,
        height,
        xywh,
        index,
      },
    };
  });

  // The viewer's active layer, as the CRUD `addBlock` path stamps it
  // (ADR 0031 §6): several blocks at once go straight to `store.addBlocks`.
  blocks.forEach(({ blockProps }) => applyCreationLayer(std, blockProps));
  const blockIds = std.store.addBlocks(blocks, gfx.surface);

  gfx.selection.set({
    elements: blockIds,
    editing: false,
  });

  if (isMultiple) {
    std.command.exec(autoResizeElementsCommand);
  }

  return blockIds;
}

export function calcBoundByOrigin(
  point: IVec,
  inTopLeft = false,
  width = SURFACE_IMAGE_CARD_WIDTH,
  height = SURFACE_IMAGE_CARD_HEIGHT
) {
  return inTopLeft
    ? new Bound(point[0], point[1], width, height)
    : Bound.fromCenter(point, width, height);
}

export function duplicate(block: ImageBlockComponent) {
  const model = block.model;
  const blockProps = getBlockProps(model);
  const {
    width: _width,
    height: _height,
    xywh: _xywh,
    rotate: _rotate,
    zIndex: _zIndex,
    ...duplicateProps
  } = blockProps;

  const { store } = model;
  const parent = store.getParent(model);
  if (!parent) {
    console.error(`Parent not found for block(${model.flavour}) ${model.id}`);
    return;
  }

  const index = parent?.children.indexOf(model);
  const duplicateId = store.addBlock(
    model.flavour,
    duplicateProps,
    parent,
    index + 1
  );

  const editorHost = block.host;
  editorHost.updateComplete
    .then(() => {
      const { selection } = editorHost;
      selection.setGroup('note', [
        selection.create(BlockSelection, {
          blockId: duplicateId,
        }),
      ]);
      if (isInsidePageEditor(editorHost)) {
        const duplicateElement = editorHost.view.getBlock(duplicateId);
        if (duplicateElement) {
          duplicateElement.scrollIntoView(true);
        }
      }
    })
    .catch(console.error);
}
