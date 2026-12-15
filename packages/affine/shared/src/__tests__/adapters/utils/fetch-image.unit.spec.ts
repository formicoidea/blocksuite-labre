/**
 * `FetchUtils.fetchImage`, the fetch behind image import, the canvas export
 * and copy-as-image (#854).
 *
 * Two holes are closed here. Its "same origin" and "already proxied" checks
 * were string prefixes, so `https://app.example.com.evil.net` passed for the
 * page's origin and a look-alike of a bare-origin proxy passed for the proxy:
 * both were fetched direct. And when the proxied fetch failed it fetched the
 * third-party URL direct from the user's browser, so a host that set a proxy
 * to keep its users' requests away from third parties did not get that.
 * Product owner decision of 2026-12-15: no fallback, the fetch answers `null`
 * (its callers already handle a failed fetch). A host that set NO proxy
 * (`''`) still fetches direct: that is its explicit choice.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FetchUtils } from '../../../adapters/utils/fetch';

const PROXY = 'https://proxy.example.com';
const REMOTE = 'https://images.example.org/pixel.png';
/** happy-dom's own handle on the window, to move the page origin. */
const { happyDOM } = window as unknown as {
  happyDOM: { setURL(url: string): void };
};
const viaProxy = (url: string) => `${PROXY}?url=${encodeURIComponent(url)}`;

let fetchSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchSpy = vi.fn(async () => new Response('ok'));
  vi.stubGlobal('fetch', fetchSpy);
  // A refused fetch is logged once; the spec reads the answer instead.
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const fetchedUrls = () => fetchSpy.mock.calls.map(([url]) => url);

describe('FetchUtils.fetchImage (#854)', () => {
  it('sends a look-alike of the proxy through the proxy', async () => {
    const lookAlike = 'https://proxy.example.com.evil.net/pixel.png';
    await FetchUtils.fetchImage(lookAlike, undefined, PROXY);
    expect(fetchedUrls()).toEqual([viaProxy(lookAlike)]);
  });

  it('does not take a look-alike of the page origin for the page', async () => {
    // A page origin with no port, so a suffix still makes a valid host.
    const page = window.location.href;
    happyDOM.setURL('https://app.example.com/doc');
    try {
      const lookAlike = 'https://app.example.com.evil.net/pixel.png';
      await FetchUtils.fetchImage(lookAlike, undefined, PROXY);
      expect(fetchedUrls()).toEqual([viaProxy(lookAlike)]);
    } finally {
      happyDOM.setURL(page);
    }
  });

  it('fetches the page origin and an already proxied URL as they are', async () => {
    const own = `${window.location.origin}/pixel.png`;
    await FetchUtils.fetchImage(own, undefined, PROXY);
    await FetchUtils.fetchImage(viaProxy(REMOTE), undefined, PROXY);
    expect(fetchedUrls()).toEqual([own, viaProxy(REMOTE)]);
  });

  it('does not fetch direct when the proxy refuses', async () => {
    fetchSpy.mockImplementation(async () => new Response('', { status: 502 }));
    expect(await FetchUtils.fetchImage(REMOTE, undefined, PROXY)).toBeNull();
    expect(fetchedUrls()).toEqual([viaProxy(REMOTE)]);
  });

  it('does not fetch direct when the proxy is unreachable', async () => {
    fetchSpy.mockImplementation(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await FetchUtils.fetchImage(REMOTE, undefined, PROXY)).toBeNull();
    expect(fetchedUrls()).toEqual([viaProxy(REMOTE)]);
  });

  it('fetches direct when the host set no proxy', async () => {
    const res = await FetchUtils.fetchImage(REMOTE, undefined, '');
    expect(res).not.toBeNull();
    expect(fetchedUrls()).toEqual([REMOTE]);
  });
});
