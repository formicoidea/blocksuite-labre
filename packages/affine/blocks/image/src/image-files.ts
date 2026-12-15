import { typeUntypedImages } from '@labre/affine-shared/untyped-images';

/**
 * Keeps the image files, in order. A typed file is kept when its type is an
 * image; a file with no MIME type is kept when its first bytes are an image,
 * and comes back re-wrapped with that type (name and `lastModified` kept).
 *
 * Some pickers hand out files with `type: ""` (`showOpenFilePicker()` in the
 * Android WebView, some HEIC/AVIF or extension-less files); filtering on
 * `file.type` alone dropped them silently (#842, port of
 * toeverything/AFFiNE#16069). The editor's own intakes type such files where
 * they enter (#853); this still holds for a host handing files straight to
 * `addImages` or `addSiblingImageBlocks`, which are public.
 */
export async function normalizeImageFiles(files: File[]): Promise<File[]> {
  const typed = await typeUntypedImages(files);
  return typed.filter(file => file.type.startsWith('image/'));
}
