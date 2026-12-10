import type { TransformerMiddleware } from '@labre/store';
import { StoreExtension } from '@labre/store';
import { signal } from '@preact/signals-core';

import { DEFAULT_IMAGE_PROXY_ENDPOINT } from '../../consts';

export const customImageProxyMiddleware = (
  imageProxyURL: string
): TransformerMiddleware => {
  return ({ adapterConfigs }) => {
    adapterConfigs.set('imageProxy', imageProxyURL);
  };
};

// Module-wide so that transformer jobs built outside a store (playground
// panels, host-side importers) follow `setImageProxyURL` too.
let imageProxyMiddlewareURL = DEFAULT_IMAGE_PROXY_ENDPOINT;

export const setImageProxyMiddlewareURL = (url: string) => {
  imageProxyMiddlewareURL = url;
};

/**
 * Reads the URL at run time: a `setImageProxyURL` made after module load
 * reaches every job using this middleware.
 */
export const defaultImageProxyMiddleware: TransformerMiddleware = ({
  adapterConfigs,
}) => {
  adapterConfigs.set('imageProxy', imageProxyMiddlewareURL);
};

/**
 * The ONE seam governing every remote-image fetch the library performs on the
 * host's behalf: link-card favicons and og:images, image import, canvas
 * PNG/PDF export, copy-as-image. An empty URL means « fetch direct ».
 * See `docs/integrate/04-host-seams.md`.
 *
 * The URL is a signal (#844, port of toeverything/AFFiNE#16009): a card that
 * calls `buildUrl` in its render re-renders when the host calls
 * `setImageProxyURL` after the card was drawn.
 */
// TODO(@mirone): this should be configured when setup instead of runtime
export class ImageProxyService extends StoreExtension {
  static override key = 'image-proxy';

  private readonly _imageProxyURL$ = signal(DEFAULT_IMAGE_PROXY_ENDPOINT);

  setImageProxyURL(url: string) {
    this._imageProxyURL$.value = url;
    setImageProxyMiddlewareURL(url);
  }

  buildUrl(imageUrl: string) {
    if (!this.imageProxyURL || imageUrl.startsWith(this.imageProxyURL)) {
      return imageUrl;
    }

    return `${this.imageProxyURL}?url=${encodeURIComponent(imageUrl)}`;
  }

  /**
   * The `crossorigin` value for an `<img>` showing `src`: `'anonymous'` when
   * `src` is served by the proxy, so the image stays readable by a canvas
   * export or a copy-as-image, `undefined` otherwise (#844). Upstream sets the
   * attribute on every card image; here a host may set no proxy (`''`), and a
   * remote image fetched direct rarely sends CORS headers: with the attribute
   * it would not display at all.
   */
  crossOriginOf(src: string): 'anonymous' | undefined {
    const proxy = this.imageProxyURL;
    return proxy && src.startsWith(proxy) ? 'anonymous' : undefined;
  }

  get imageProxyURL() {
    return this._imageProxyURL$.value;
  }
}
