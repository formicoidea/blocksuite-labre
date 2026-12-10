/** `file-type` reads at most this many bytes from the start of a file. */
const FILE_TYPE_SAMPLE_SIZE = 4100;

async function detectImageType(file: File): Promise<string | null> {
  try {
    const buffer = await file.slice(0, FILE_TYPE_SAMPLE_SIZE).arrayBuffer();
    const FileType = await import('file-type');
    const fileType = await FileType.fileTypeFromBuffer(buffer);
    return fileType?.mime.startsWith('image/') ? fileType.mime : null;
  } catch (error) {
    // Skip this file only, so the other files of the batch are still inserted.
    console.error(`Failed to detect the type of ${file.name}`, error);
    return null;
  }
}

/**
 * Keeps the image files, in order. A typed file is kept when its type is an
 * image; a file with no MIME type is kept when its first bytes are an image,
 * and comes back re-wrapped with that type (name and `lastModified` kept).
 *
 * Some pickers hand out files with `type: ""` (`showOpenFilePicker()` in the
 * Android WebView, some HEIC/AVIF or extension-less files); filtering on
 * `file.type` alone dropped them silently (#842, port of
 * toeverything/AFFiNE#16069).
 */
export async function normalizeImageFiles(files: File[]): Promise<File[]> {
  const images = await Promise.all(
    files.map(async file => {
      if (file.type) {
        return file.type.startsWith('image/') ? file : null;
      }

      const type = await detectImageType(file);
      if (!type) return null;

      return new File([file], file.name, {
        type,
        lastModified: file.lastModified,
      });
    })
  );

  return images.filter(file => file !== null);
}
