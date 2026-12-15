/** `file-type` reads at most this many bytes from the start of a file. */
const FILE_TYPE_SAMPLE_SIZE = 4100;

async function sniffImageType(file: File): Promise<string | null> {
  try {
    const buffer = await file.slice(0, FILE_TYPE_SAMPLE_SIZE).arrayBuffer();
    const FileType = await import('file-type');
    const fileType = await FileType.fileTypeFromBuffer(buffer);
    return fileType?.mime.startsWith('image/') ? fileType.mime : null;
  } catch (error) {
    // This file stays untyped; the other files of the batch are still typed.
    console.error(`Failed to detect the type of ${file.name}`, error);
    return null;
  }
}

/**
 * The same files, in order, an untyped one re-wrapped with its image MIME type
 * when its first bytes are an image (name and `lastModified` kept). A file the
 * browser typed is never retyped, and an untyped file that is not an image is
 * returned untouched.
 *
 * Some sources hand out files with `type: ""` (`showOpenFilePicker()` in the
 * Android WebView, some HEIC/AVIF or extension-less files). Every intake
 * routes on `file.type.startsWith('image/')`, so such a photo became an
 * attachment, or nothing. Typing it once where files enter the editor (a
 * drop, a canvas paste, and the two callers that route a chosen file: Replace
 * and the basket) makes every one of those checks right (#853, after #842).
 *
 * Its own entry (`@labre/affine-shared/untyped-images`), out of the `./utils`
 * barrel and so out of the file chooser: `file-type` pulls Node-only modules
 * a neutral bundle cannot resolve, and the barrel is in every headless
 * interchange graph (`interchange-headless.unit.spec.ts`, `affine/all`).
 *
 * Images only: an untyped `.bpmn` or `.zip` reaches its importer exactly as
 * before.
 */
export async function typeUntypedImages(files: File[]): Promise<File[]> {
  return Promise.all(
    files.map(async file => {
      if (file.type) return file;
      const type = await sniffImageType(file);
      if (!type) return file;
      return new File([file], file.name, {
        type,
        lastModified: file.lastModified,
      });
    })
  );
}
