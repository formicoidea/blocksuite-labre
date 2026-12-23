import { DEFAULT_IMAGE_PROXY_ENDPOINT } from '@labre/affine-shared/consts';
import { http, HttpResponse } from 'msw';

const NOT_FOUND = 404;

/**
 * The image proxy, serving `originalUrl` only. msw ignores a query written in
 * a handler's address, so the image asked for is compared here: any other one
 * is not found.
 */
export const imageProxyHandler = (originalUrl: string, type: string) =>
  http.get(DEFAULT_IMAGE_PROXY_ENDPOINT, ({ request }) =>
    new URL(request.url).searchParams.get('url') === originalUrl
      ? new HttpResponse(new Blob(['mock image data'], { type }), {
          headers: { 'Content-Type': type },
        })
      : new HttpResponse(null, { status: NOT_FOUND })
  );
