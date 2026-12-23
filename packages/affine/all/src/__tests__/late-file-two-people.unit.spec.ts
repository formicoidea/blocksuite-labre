/**
 * A picture inserted by one person shows on the other's page by itself.
 *
 * The host names a file before its upload ends, so the block reaches the other
 * person first. Their page asked for the file once and said « Image not found »
 * until it was reloaded. Two real page editors on one document; the rules of
 * the wait itself are in `resource-controller-late-blob.unit.spec.ts`.
 */
import { addSiblingImageBlocks } from '@labre/affine-block-image';
import { afterEach, expect, test, vi } from 'vitest';

import {
  FileServer,
  type MountedPage,
  mountTwoPeople,
  namedFiles,
} from './utils/mounted-page.js';

vi.mock('@labre/affine-shared/utils', async original => ({
  ...(await original<typeof import('@labre/affine-shared/utils')>()),
  // happy-dom decodes no picture.
  readImageSize: async () => ({ width: 10, height: 10 }),
}));

/** The first retry comes after two seconds. */
const RETRIED = { timeout: 6_000 };

const picture = () =>
  new File([new Uint8Array([1, 2, 3])], 'a.png', { type: 'image/png' });

/** What the person sees where the picture is. */
function sees({ viewport }: MountedPage) {
  const image = viewport.querySelector('affine-image');
  if (image?.querySelector('img')) return 'picture';
  const card = image?.querySelector('.affine-image-fallback-card');
  if (card?.classList.contains('error')) return 'error';
  if (card?.classList.contains('loading')) return 'loading';
  return 'nothing';
}

const people: MountedPage[] = [];

afterEach(() => {
  people.splice(0).forEach(person => person.leave());
});

test('the other person sees it load, then sees it', async () => {
  const server = new FileServer();
  const sent = Promise.withResolvers<void>();
  server.network = sent.promise;
  const { author, other } = await mountTwoPeople(server);
  people.push(author, other);

  await addSiblingImageBlocks(author.std, [picture()], author.paragraph);
  await vi.waitFor(() => expect(sees(author)).toBe('picture'));
  expect(namedFiles(other.store)).toEqual(namedFiles(author.store));
  await vi.waitFor(() => expect(sees(other)).toBe('loading'));

  sent.resolve();
  await vi.waitFor(() => expect(sees(other)).toBe('picture'), RETRIED);
});
