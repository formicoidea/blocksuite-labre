/**
 * Why this spec exists (#844, port of toeverything/AFFiNE#16009): a link
 * card's favicon and og:image load through `ImageProxyService`, and two
 * things were missing.
 *
 * - The proxied `<img>` carried no `crossorigin`, so it was fetched in
 *   no-cors mode and a canvas export or a copy-as-image could not read it.
 *   The attribute is set only when the source goes through the proxy: with
 *   no proxy (`''`) the card shows the remote URL itself, which rarely sends
 *   CORS headers and would not display at all with the attribute.
 * - The proxy URL was a plain field, so a card drawn before the host called
 *   `setImageProxyURL` kept the old URL until something else re-rendered it.
 *
 * The real `bookmark-card` is mounted against a stand-in block that holds
 * only what the card reads.
 */
import { ImageProxyService } from '@labre/affine-shared/adapters';
import { DEFAULT_IMAGE_PROXY_ENDPOINT } from '@labre/affine-shared/consts';
import { ThemeProvider } from '@labre/affine-shared/services';
import { signal } from '@preact/signals-core';
import { Subject } from 'rxjs';
import { afterEach, describe, expect, it } from 'vitest';

import { BookmarkCard } from '../components/bookmark-card';

const TAG = 'bookmark-card';
if (!customElements.get(TAG)) customElements.define(TAG, BookmarkCard);

const ICON = 'https://example.com/favicon.png';
const BANNER = 'https://example.com/og.png';
const PROXY = 'https://proxy.test/image';
const proxied = (url: string) => `${PROXY}?url=${encodeURIComponent(url)}`;

const mounted: HTMLElement[] = [];
afterEach(() => {
  mounted.splice(0).forEach(el => el.remove());
  // `setImageProxyURL` also moves the module-wide middleware URL, and the
  // browser session is shared (`isolate: false`): put the default back.
  new ImageProxyService({} as never).setImageProxyURL(
    DEFAULT_IMAGE_PROXY_ENDPOINT
  );
});

async function mountCard(imageProxy: ImageProxyService) {
  const theme$ = signal('light');
  const std = {
    get: (id: unknown) => {
      if (id === ThemeProvider) return { theme: theme$.value, theme$ };
      throw new Error('unexpected std.get');
    },
    getOptional: () => null,
  };
  const bookmark = {
    model: {
      props: { url: 'https://example.com', style: 'horizontal' },
      propsUpdated: new Subject<void>(),
    },
    linkPreview$: signal({
      icon: ICON,
      image: BANNER,
      title: 'Example',
      description: 'An example page',
    }),
    selected$: signal(false),
    isCommentHighlighted: false,
    std,
    store: { get: () => imageProxy },
    handleClick: () => {},
    handleDoubleClick: () => {},
    open: () => {},
  };
  const card = document.createElement(TAG) as BookmarkCard;
  card.bookmark = bookmark as never;
  card.loading = false;
  card.error = false;
  document.body.append(card);
  mounted.push(card);
  await card.updateComplete;
  return card;
}

const imagesOf = (card: HTMLElement) =>
  Array.from(card.querySelectorAll('img')).map(img => ({
    src: img.getAttribute('src'),
    crossorigin: img.getAttribute('crossorigin'),
  }));

describe('bookmark card images through the image proxy (#844)', () => {
  it('loads the proxied favicon and banner with crossorigin', async () => {
    const imageProxy = new ImageProxyService({} as never);
    imageProxy.setImageProxyURL(PROXY);
    const card = await mountCard(imageProxy);

    expect(imagesOf(card)).toEqual([
      { src: proxied(ICON), crossorigin: 'anonymous' },
      { src: proxied(BANNER), crossorigin: 'anonymous' },
    ]);
  });

  it('shows the remote images without crossorigin when no proxy is set', async () => {
    const imageProxy = new ImageProxyService({} as never);
    imageProxy.setImageProxyURL('');
    const card = await mountCard(imageProxy);

    expect(imagesOf(card)).toEqual([
      { src: ICON, crossorigin: null },
      { src: BANNER, crossorigin: null },
    ]);
  });

  it('follows a setImageProxyURL made after the card was drawn', async () => {
    const imageProxy = new ImageProxyService({} as never);
    imageProxy.setImageProxyURL('');
    const card = await mountCard(imageProxy);

    imageProxy.setImageProxyURL(PROXY);
    await card.updateComplete;

    expect(imagesOf(card)).toEqual([
      { src: proxied(ICON), crossorigin: 'anonymous' },
      { src: proxied(BANNER), crossorigin: 'anonymous' },
    ]);
  });
});
