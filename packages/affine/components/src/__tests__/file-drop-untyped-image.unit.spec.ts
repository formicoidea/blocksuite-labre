/**
 * A dropped photo with no MIME type reaches the drop options typed (#853).
 *
 * Some sources hand out files with `type: ""` (Android WebView, HEIC/AVIF,
 * extension-less files). The image option takes `file.type` starting with
 * `image/`, the attachment option everything else, and the first that accepts
 * wins: an untyped photo was dropped as an attachment card. The native drop
 * now types such a file from its bytes before any option sees it.
 *
 * What it would catch: an untyped PNG offered to the options untyped (so the
 * attachment option takes it); a typed non-image retyped, or no longer
 * reaching the attachment option.
 */
import type { BlockStdScope } from '@labre/std';
import { describe, expect, it, vi } from 'vitest';

import { DropIndicator } from '../drop-indicator/drop-indicator';
import {
  type DropProps,
  FileDropExtension,
} from '../drop-indicator/file-drop-manager';

if (!customElements.get('affine-drop-indicator')) {
  customElements.define('affine-drop-indicator', DropIndicator);
}

/** A 1×1 PNG. */
const PNG_BYTES = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC'
  ),
  c => c.charCodeAt(0)
);

/** Which option took the drop, and the files it was given. */
type Taken = { by: 'image' | 'attachment'; files: File[] };

/** Mounts the drop manager over the two options the editor registers. */
function mountDrop() {
  const taken: Taken[] = [];
  const handlers = new Map<string, (context: unknown) => void>();
  const options = [
    {
      flavour: 'affine:image',
      onDrop: ({ files }: DropProps) => {
        const images = files.filter(f => f.type.startsWith('image/'));
        if (!images.length) return false;
        taken.push({ by: 'image', files: images });
        return true;
      },
    },
    {
      flavour: 'affine:attachment',
      onDrop: ({ files }: DropProps) => {
        const others = files.filter(f => !f.type.startsWith('image/'));
        if (!others.length) return false;
        taken.push({ by: 'attachment', files: others });
        return true;
      },
    },
  ];
  const std = {
    host: document.createElement('div'),
    store: { readonly: false },
    event: {
      disposables: { add: () => {} },
      add: (name: string, handler: (context: unknown) => void) => {
        handlers.set(name, handler);
      },
    },
    dnd: { monitor: () => () => {} },
    provider: { getAll: () => new Map(options.map(o => [o.flavour, o])) },
    getOptional: () => null,
  } as unknown as BlockStdScope;
  new FileDropExtension(std).mounted();

  const drop = (files: File[]) => {
    const raw = {
      x: 0,
      y: 0,
      dataTransfer: { files, effectAllowed: 'all' },
      preventDefault: () => {},
    };
    handlers.get('nativeDrop')?.({ get: () => ({ raw }) });
  };
  return { taken, drop };
}

describe('dropping a file with no MIME type', () => {
  it('drops an untyped PNG as an image, typed', async () => {
    const { taken, drop } = mountDrop();

    drop([new File([PNG_BYTES], 'photo')]);

    await vi.waitFor(() => expect(taken).toHaveLength(1));
    expect(taken[0]?.by).toBe('image');
    expect(taken[0]?.files.map(f => [f.name, f.type])).toEqual([
      ['photo', 'image/png'],
    ]);
  });

  it('still drops a typed non-image as an attachment, type kept', async () => {
    const { taken, drop } = mountDrop();
    const pdf = new File(['%PDF-1.4'], 'a.pdf', { type: 'application/pdf' });

    drop([pdf]);

    await vi.waitFor(() => expect(taken).toHaveLength(1));
    expect(taken[0]?.by).toBe('attachment');
    expect(taken[0]?.files[0]).toBe(pdf);
  });
});
