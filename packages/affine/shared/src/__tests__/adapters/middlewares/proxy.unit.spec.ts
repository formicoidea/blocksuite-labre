import { effect } from '@preact/signals-core';
import { afterEach, describe, expect, it } from 'vitest';

import {
  defaultImageProxyMiddleware,
  ImageProxyService,
} from '../../../adapters/middlewares/proxy';
import { DEFAULT_IMAGE_PROXY_ENDPOINT } from '../../../consts';

/**
 * `ImageProxyService` is the ONE seam governing every remote-image fetch the
 * library performs on the host's behalf (link-card favicons and og:images,
 * image import, canvas export — see `docs/integrate/04-host-seams.md`). Three
 * contracts are pinned here:
 *
 * - an empty proxy means « fetch direct »: `buildUrl` hands the image URL
 *   back untouched instead of producing a dangling `?url=…`;
 * - the default transformer middleware reads the proxy URL at run time, so a
 *   `setImageProxyURL` made after module load reaches every job that uses it
 *   (it used to capture the module-load value forever);
 * - the proxy URL is a signal and `crossOriginOf` answers `anonymous` only
 *   for a proxied source (#844, port of toeverything/AFFiNE#16009): a card
 *   drawn before `setImageProxyURL` follows it, and with no proxy a remote
 *   image without CORS headers still displays.
 */
const REMOTE = 'https://example.com/a.png';
const service = () => new ImageProxyService({} as never);
const configsOf = (middleware: typeof defaultImageProxyMiddleware) => {
  const adapterConfigs = new Map<string, string>();
  middleware({ adapterConfigs } as never);
  return adapterConfigs;
};

// The middleware URL is module-wide: every test starts from the default.
afterEach(() => {
  service().setImageProxyURL(DEFAULT_IMAGE_PROXY_ENDPOINT);
});

describe('ImageProxyService.buildUrl', () => {
  it('routes through the proxy by default', () => {
    expect(service().buildUrl(REMOTE)).toBe(
      `${DEFAULT_IMAGE_PROXY_ENDPOINT}?url=${encodeURIComponent(REMOTE)}`
    );
  });

  it('does not proxy twice', () => {
    const svc = service();
    const proxied = svc.buildUrl(REMOTE);
    expect(svc.buildUrl(proxied)).toBe(proxied);
  });

  it('returns the URL untouched when the proxy is empty', () => {
    const svc = service();
    svc.setImageProxyURL('');
    expect(svc.buildUrl(REMOTE)).toBe(REMOTE);
  });
});

describe('defaultImageProxyMiddleware', () => {
  it('sets the default proxy until told otherwise', () => {
    expect(configsOf(defaultImageProxyMiddleware).get('imageProxy')).toBe(
      DEFAULT_IMAGE_PROXY_ENDPOINT
    );
  });

  it('follows setImageProxyURL made after module load', () => {
    service().setImageProxyURL('');
    expect(configsOf(defaultImageProxyMiddleware).get('imageProxy')).toBe('');

    service().setImageProxyURL('https://proxy.test/image');
    expect(configsOf(defaultImageProxyMiddleware).get('imageProxy')).toBe(
      'https://proxy.test/image'
    );
  });
});

describe('ImageProxyService reactivity (#844)', () => {
  it('notifies a reader of buildUrl when setImageProxyURL changes the proxy', () => {
    const svc = service();
    const urls: string[] = [];
    const dispose = effect(() => {
      urls.push(svc.buildUrl(REMOTE));
    });

    svc.setImageProxyURL('https://proxy.test/image');
    svc.setImageProxyURL('');
    dispose();

    expect(urls).toEqual([
      `${DEFAULT_IMAGE_PROXY_ENDPOINT}?url=${encodeURIComponent(REMOTE)}`,
      `https://proxy.test/image?url=${encodeURIComponent(REMOTE)}`,
      REMOTE,
    ]);
  });
});

describe('ImageProxyService.crossOriginOf (#844)', () => {
  it('is anonymous for a source served by the proxy', () => {
    const svc = service();
    expect(svc.crossOriginOf(svc.buildUrl(REMOTE))).toBe('anonymous');
  });

  it('is undefined for a source the proxy does not serve', () => {
    expect(service().crossOriginOf(REMOTE)).toBeUndefined();
  });

  it('is undefined when the host set no proxy', () => {
    const svc = service();
    svc.setImageProxyURL('');
    expect(svc.crossOriginOf(svc.buildUrl(REMOTE))).toBeUndefined();
  });
});
