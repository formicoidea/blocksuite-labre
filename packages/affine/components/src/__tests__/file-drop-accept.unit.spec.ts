/**
 * One drop is shared between the drop options by what each accepts (#887).
 *
 * The options were chained "the first that returns true wins": the
 * attachment option, registered before the image option, took the PDF of a
 * drop holding a PDF and a PNG and ended the drop, so the image was lost.
 * An option now declares the files it takes (`FileDropOptions.accept`), is
 * offered only those, and the drop goes on with the rest. Options run one
 * after the other: a group that returns the ids it placed sets the target of
 * the next, so in the page the second group lands after the first, whatever
 * upload ends first.
 *
 * What it would catch: a mixed drop that reaches one option only; an option
 * offered files it does not accept; a legacy option (no `accept`) that no
 * longer gets every file left, or whose `true` no longer ends the drop; in
 * the page, a second group aimed at the drop target instead of after the
 * first group. The canvas layout (no overlap) is held by the integration
 * spec `edgeless/file-drop-mixed.spec.ts`.
 *
 * The type guard below holds the release rule: a host's option of the
 * previous shape still compiles (`yarn build` typechecks it).
 */
import type { BlockStdScope } from '@labre/std';
import { describe, expect, it, vi } from 'vitest';

import { DropIndicator } from '../drop-indicator/drop-indicator';
import {
  type DropProps,
  FileDropExtension,
  type FileDropOptions,
} from '../drop-indicator/file-drop-manager';

/** A host option of the shape before `accept`, verbatim. Never run. */
export const legacyOption: FileDropOptions = {
  flavour: 'host:file',
  onDrop: (_props: DropProps): boolean => true,
};

if (!customElements.get('affine-drop-indicator')) {
  customElements.define('affine-drop-indicator', DropIndicator);
}

const isImage = (file: File) => file.type.startsWith('image/');

type Offer = { by: string; files: string[]; target: string | undefined };

/** The page block the pointer is over, the drop line above it. */
const PARAGRAPH_TARGET = {
  modelState: { model: { id: 'paragraph' } },
  placement: 'before',
};

/**
 * Mounts the drop manager over `options`; `onTarget` puts the pointer over
 * a page block, otherwise it is over no block (the canvas).
 */
function mountDrop(options: FileDropOptions[], onTarget = false) {
  const handlers = new Map<string, (context: unknown) => void>();
  const std = {
    host: document.createElement('div'),
    store: {
      readonly: false,
      disposed: false,
      getBlock: (id: string) => ({ model: { id } }),
    },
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
  const extension = new FileDropExtension(std);
  if (onTarget) {
    Object.defineProperty(extension, 'dropTarget$', {
      value: { peek: () => PARAGRAPH_TARGET, subscribe: () => () => {} },
    });
  }
  extension.mounted();

  return (files: File[]) => {
    const raw = {
      x: 0,
      y: 0,
      dataTransfer: { files, effectAllowed: 'all' },
      preventDefault: () => {},
    };
    handlers.get('nativeDrop')?.({ get: () => ({ raw }) });
  };
}

/** An option that records its offer and answers `answer`. */
function option(
  offers: Offer[],
  by: string,
  answer: (props: DropProps) => boolean | Promise<string[]>,
  accept?: (file: File) => boolean
): FileDropOptions {
  return {
    flavour: by,
    accept,
    onDrop: props => {
      offers.push({
        by,
        files: props.files.map(f => f.name),
        target: (props.targetModel as { id?: string } | null)?.id,
      });
      return answer(props);
    },
  };
}

/** Both options of a mixed drop were offered their files. */
const BOTH = 2;

const png = () => new File(['png'], 'photo.png', { type: 'image/png' });
const pdf = () => new File(['%PDF'], 'a.pdf', { type: 'application/pdf' });

describe('sharing one drop between the drop options', () => {
  it('offers each option the files it accepts, and both land', async () => {
    const offers: Offer[] = [];
    const drop = mountDrop([
      option(
        offers,
        'attachment',
        () => true,
        f => !isImage(f)
      ),
      option(offers, 'image', () => true, isImage),
    ]);

    drop([png(), pdf()]);

    await vi.waitFor(() => expect(offers).toHaveLength(BOTH));
    expect(offers.map(({ by, files }) => [by, files])).toEqual([
      ['attachment', ['a.pdf']],
      ['image', ['photo.png']],
    ]);
  });

  it('skips an option that accepts none of the files', async () => {
    const offers: Offer[] = [];
    const drop = mountDrop([
      option(offers, 'image', () => true, isImage),
      option(
        offers,
        'attachment',
        () => true,
        f => !isImage(f)
      ),
    ]);

    drop([pdf()]);

    await vi.waitFor(() => expect(offers).toHaveLength(1));
    expect(offers[0]?.by).toBe('attachment');
  });

  it('gives a legacy option every file left; its true ends the drop', async () => {
    const offers: Offer[] = [];
    const drop = mountDrop([
      option(offers, 'host', () => true),
      option(offers, 'image', () => true, isImage),
    ]);

    drop([png(), pdf()]);

    await vi.waitFor(() => expect(offers).toHaveLength(1));
    await new Promise(resolve => setTimeout(resolve));
    expect(offers).toEqual([
      { by: 'host', files: ['photo.png', 'a.pdf'], target: undefined },
    ]);
  });

  it('goes on past a legacy option that answers false', async () => {
    const offers: Offer[] = [];
    const drop = mountDrop([
      option(offers, 'host', () => false),
      option(offers, 'image', () => true, isImage),
    ]);

    drop([png()]);

    await vi.waitFor(() => expect(offers).toHaveLength(BOTH));
    expect(offers[1]?.by).toBe('image');
  });

  it('in the page, aims the next group after the last block placed', async () => {
    const offers: Offer[] = [];
    const placements: DropProps['placement'][] = [];
    const drop = mountDrop(
      [
        option(
          offers,
          'attachment',
          async ({ placement }) => {
            placements.push(placement);
            return ['att-1', 'att-2'];
          },
          f => !isImage(f)
        ),
        option(
          offers,
          'image',
          async ({ placement }) => {
            placements.push(placement);
            return ['img-1'];
          },
          isImage
        ),
      ],
      true
    );

    drop([png(), pdf()]);

    await vi.waitFor(() => expect(offers).toHaveLength(BOTH));
    expect(offers.map(o => o.target)).toEqual(['paragraph', 'att-2']);
    expect(placements).toEqual(['before', 'after']);
  });
});
