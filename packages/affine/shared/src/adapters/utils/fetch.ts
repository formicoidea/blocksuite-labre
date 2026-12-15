import { isUrlUnder } from '../middlewares/proxy.js';

/**
 * Fetches an image for the library (image import, canvas export,
 * copy-as-image). With a proxy set, a remote URL goes through it and ONLY
 * through it: when the proxy refuses or is unreachable the answer is `null`,
 * never a direct fetch from the user's browser, which would hand the URL to
 * the third party the host set a proxy to avoid (#854, product owner decision
 * of 2026-12-15). With no proxy (`''`) every URL is fetched direct: the
 * host's explicit choice.
 */
const fetchImage = async (url: string, init?: RequestInit, proxy?: string) => {
  try {
    if (!proxy) {
      return await fetch(url, init);
    }
    if (url.startsWith('blob:')) {
      return await fetch(url, init);
    }
    if (url.startsWith('data:')) {
      return await fetch(url, init);
    }
    // A relative URL resolves against the page: it is the page's own.
    if (isUrlUnder(url, window.location.origin)) {
      return await fetch(url, init);
    }
    // Already proxied (a link card renders `buildUrl(...)`): do not wrap twice.
    if (isUrlUnder(url, proxy)) {
      return await fetch(url, init);
    }
    const res = await fetch(proxy + '?url=' + encodeURIComponent(url), init);
    if (!res.ok) {
      throw new Error('Network response was not ok');
    }
    return res;
  } catch (error) {
    console.warn('Error fetching image:', error);
    return null;
  }
};

const fetchable = (url: string) =>
  url.startsWith('http:') ||
  url.startsWith('https:') ||
  url.startsWith('data:');

export const FetchUtils = {
  fetchImage,
  fetchable,
};
