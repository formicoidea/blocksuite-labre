import { applyCreationLayer } from '@labre/affine-block-surface';
import { toast } from '@labre/affine-components/toast';
import {
  type AttachmentBlockModel,
  type AttachmentBlockProps,
  AttachmentBlockSchema,
} from '@labre/affine-model';
import {
  EMBED_CARD_HEIGHT,
  EMBED_CARD_WIDTH,
} from '@labre/affine-shared/consts';
import {
  type AttachmentUploadedEvent,
  FILE_READONLY_MEANWHILE,
  FileSizeLimitProvider,
  TelemetryProvider,
  TOAST_DOWNLOAD_IN_PROGRESS,
  TOAST_UPLOAD_SIZE_LIMIT,
  translateKey,
} from '@labre/affine-shared/services';
import { formatSize } from '@labre/affine-shared/utils';
import { Bound, type IVec, Vec } from '@labre/global/gfx';
import type { BlockStdScope } from '@labre/std';
import { GfxControllerIdentifier } from '@labre/std/gfx';
import type { BlockModel } from '@labre/store';

import type { AttachmentBlockComponent } from './attachment-block';
import { attachmentBlobType } from './blob-type.js';
import { withHtmlDefaultView } from './html-attachment.js';
import {
  ATTACHMENT_TOAST_DOWNLOAD_FAILED,
  ATTACHMENT_TOAST_DOWNLOADING,
} from './translations';

export async function getAttachmentBlob(model: AttachmentBlockModel) {
  const { sourceId$, type$ } = model.props;
  const sourceId = sourceId$.peek();
  const type = type$.peek();
  if (!sourceId) return null;

  const doc = model.store;
  const blob = await doc.blobSync.get(sourceId);
  if (!blob) return null;

  return new Blob([blob], { type });
}

/**
 * Whether an attachment offers Download: the toolbar's action and the card's
 * read-only button (#744) ask the same question. A citation's card has none.
 */
export function isDownloadableAttachment(model: AttachmentBlockModel) {
  return model.props.style !== 'citation' && !model.props.footnoteIdentifier;
}

/**
 * Since the size of the attachment may be very large,
 * the download process may take a long time!
 */
export function downloadAttachmentBlob(block: AttachmentBlockComponent) {
  const { host, model, blobUrl, resourceController, std } = block;

  if (resourceController.state$.peek().downloading) {
    toast(host, translateKey(std, ...TOAST_DOWNLOAD_IN_PROGRESS));
    return;
  }

  const name = model.props.name;
  const shortName = name.length < 20 ? name : name.slice(0, 20) + '...';

  if (!blobUrl) {
    toast(
      host,
      translateKey(std, ...ATTACHMENT_TOAST_DOWNLOAD_FAILED, {
        name: shortName,
      })
    );
    return;
  }

  resourceController.updateState({ downloading: true });

  toast(
    host,
    translateKey(std, ...ATTACHMENT_TOAST_DOWNLOADING, { name: shortName })
  );

  const tmpLink = document.createElement('a');
  const event = new MouseEvent('click');
  tmpLink.download = name;
  tmpLink.href = blobUrl;
  tmpLink.dispatchEvent(event);
  tmpLink.remove();

  resourceController.updateState({ downloading: false });
}

export async function refreshData(block: AttachmentBlockComponent) {
  const type = block.model.props.type$.peek();

  await block.resourceController.refreshUrlWith(attachmentBlobType(type));
}

export async function getFileType(file: File) {
  if (file.type) return file.type;

  // If the file type is not available, try to get it from the buffer.
  const buffer = await file.arrayBuffer();
  const FileType = await import('file-type');
  const fileType = await FileType.fileTypeFromBuffer(buffer);
  return fileType?.mime ?? '';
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

async function buildPropsWith(
  std: BlockStdScope,
  file: File,
  embed?: boolean,
  mode: 'doc' | 'whiteboard' = 'doc'
) {
  let type = file.type;
  let category: AttachmentUploadedEvent['category'] = 'success';

  try {
    const { name, size } = file;
    // TODO(@fundon): should re-upload when upload timeout
    const sourceId = await std.store.blobSync.set(file);
    type = await getFileType(file);

    return {
      name,
      size,
      type,
      sourceId,
      embed,
    } satisfies Partial<AttachmentBlockProps>;
  } catch (err) {
    category = 'failure';
    throw err;
  } finally {
    // TODO(@fundon): should change event name because this is just a local operation.
    std.getOptional(TelemetryProvider)?.track('AttachmentUploadedEvent', {
      page: `${mode} editor`,
      module: 'attachment',
      segment: mode,
      control: 'uploader',
      type,
      category,
    });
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
 * Uploads `files` through `build`, then hands their props to `write`. Every
 * wait leaves room for the document to be locked or closed, so it is checked
 * before the upload (nothing goes to the host for nothing) and again in the
 * same tick as the write.
 */
async function uploadThenWrite<Props>(
  std: BlockStdScope,
  files: File[],
  build: (file: File) => Promise<Props>,
  write: (propsArray: Props[]) => string[]
): Promise<string[]> {
  if (!files.length || lostMeanwhile(std)) return [];
  if (hasExceeded(std, files)) return [];

  const propsArray = await Promise.all(files.map(build));
  return lostMeanwhile(std) ? [] : write(propsArray);
}

/**
 * Add a new attachment block before / after the specified block.
 */
export async function addSiblingAttachmentBlocks(
  std: BlockStdScope,
  files: File[],
  targetModel: BlockModel,
  placement: 'before' | 'after' = 'after',
  embed?: boolean
) {
  const flavour = AttachmentBlockSchema.model.flavour;
  return uploadThenWrite(
    std,
    files,
    async file => {
      const props = await buildPropsWith(std, file, embed);
      return embed === undefined ? withHtmlDefaultView(std, props) : props;
    },
    propsArray =>
      std.store.addSiblingBlocks(
        targetModel,
        propsArray.map(props => ({ ...props, flavour })),
        placement
      )
  );
}

export async function addAttachments(
  std: BlockStdScope,
  files: File[],
  point?: IVec,
  shouldTransformPoint?: boolean // determines whether we should use `toModelCoord` to convert the point
): Promise<string[]> {
  return uploadThenWrite(
    std,
    files,
    file => buildPropsWith(std, file, undefined, 'whiteboard'),
    propsArray =>
      placeAttachmentsOnCanvas(std, propsArray, point, shouldTransformPoint)
  );
}

export type AttachmentBlockSource = Pick<
  AttachmentBlockProps,
  'name' | 'size' | 'type' | 'sourceId'
>;

/**
 * Lays attachment cards out on the canvas around `point` (the viewport's
 * centre without one), in the viewer's active layer, and selects them. Shared
 * by the files path (`addAttachments`) and the asset path
 * (`addAttachmentsFromAssets`).
 */
export function placeAttachmentsOnCanvas(
  std: BlockStdScope,
  propsArray: AttachmentBlockSource[],
  point?: IVec,
  shouldTransformPoint?: boolean
): string[] {
  const gfx = std.get(GfxControllerIdentifier);
  let { x, y } = gfx.viewport.center;
  if (point) {
    shouldTransformPoint = shouldTransformPoint ?? true;
    if (shouldTransformPoint) {
      [x, y] = gfx.viewport.toModelCoord(...point);
    } else {
      [x, y] = point;
    }
  }

  const xy = [x, y];
  const gap = 32;
  const flavour = AttachmentBlockSchema.model.flavour;

  const blocks = propsArray.map((source, index) => {
    const props = withHtmlDefaultView(std, source);
    const style = 'style' in props ? props.style : 'cubeThick';
    const center = Vec.addScalar(xy, index * gap);
    // Around the point, whatever the size: a wide embed view anchored by its corner
    // would leave its buttons off the screen.
    const xywh = Bound.fromCenter(
      center,
      EMBED_CARD_WIDTH[style],
      EMBED_CARD_HEIGHT[style]
    ).serialize();
    return { flavour, blockProps: { ...props, style, xywh } };
  });

  // The viewer's active layer, as the CRUD `addBlock` path stamps it
  // (ADR 0031 §6): several blocks at once go straight to `store.addBlocks`.
  blocks.forEach(({ blockProps }) => applyCreationLayer(std, blockProps));
  const blockIds = std.store.addBlocks(blocks, gfx.surface);

  gfx.selection.set({
    elements: blockIds,
    editing: false,
  });

  return blockIds;
}
