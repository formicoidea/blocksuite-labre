import { css, html, nothing, type PropertyValues } from 'lit';

import { BaseCellRenderer } from '../../core/property/index.js';
import { createFromBaseCellRenderer } from '../../core/property/renderer.js';
import { createIcon } from '../../core/utils/uni-icon.js';
import { imagePropertyModelConfig } from './define.js';

/**
 * Schemes an `<img>` loads as they are: what this cell always rendered.
 * Matches "https://x/a.png", "data:image/png;base64,AA", "blob:https://x/1";
 * rejects "abc" and "file:/x". https://regex101.com/?regex=%5E(%3F%3Ahttps%3F%7Cdata%7Cblob)%3A&flags=i&testString=https%3A%2F%2Fx%2Fa.png
 */
const URL_SCHEME = /^(?:https?|data|blob):/i;

/**
 * Any URL scheme (RFC 3986): matches "file:/x" and "javascript:x", rejects a
 * blob key such as "n4bQgYhMfWWaL-qgxVrQFaO_TxsrC4Is0V1sFbDwCgg=".
 * https://regex101.com/?regex=%5E%5Ba-z%5D%5Ba-z0-9%2B.-%5D*%3A&flags=i&testString=file%3A%2Fx
 */
const ANY_SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * What an image cell's value points at.
 *
 * - a URL (`http(s):`, `data:`, `blob:`) is used as the `src`, as before;
 * - a value with no scheme is a BLOB ID, the form an image block keeps in its
 *   `sourceId`: the cell resolves it through the document's blob sources
 *   (`store.blobSync`), like an image block resolves its own. Before, it was
 *   handed to `src` raw, and the browser fetched it relative to the page;
 * - anything else (empty, another scheme) shows nothing. A host's own scheme
 *   (a Markdown `asset:<id>`) is the host's to turn into the bare id.
 */
export function imageCellSource(
  value: string | null | undefined
): { url: string } | { blobId: string } | null {
  const trimmed = value?.trim() ?? '';
  if (trimmed.length === 0) return null;
  if (URL_SCHEME.test(trimmed)) return { url: trimmed };
  return ANY_SCHEME.test(trimmed) ? null : { blobId: trimmed };
}

export class ImageCell extends BaseCellRenderer<string, string> {
  static override styles = css`
    affine-database-image-cell {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
    }
    affine-database-image-cell img {
      width: 20px;
      height: 20px;
    }
  `;

  /** The blob the object URL below was made for. */
  private _blobId: string | null = null;

  private _objectUrl: string | null = null;

  private _release() {
    if (this._objectUrl) URL.revokeObjectURL(this._objectUrl);
    this._objectUrl = null;
    this._blobId = null;
  }

  /**
   * Resolve a blob id through the store's blob sources. Degraded path: no
   * editor scope (no `std`, so no blob source) or a blob the sources do not
   * have — the cell shows nothing.
   */
  private async _resolve(blobId: string): Promise<void> {
    this._release();
    this._blobId = blobId;
    const blobSync = this.chromeStd?.store.blobSync;
    if (!blobSync) return;
    try {
      const blob = await blobSync.get(blobId);
      if (!blob || this._blobId !== blobId || !this.isConnected) return;
      this._objectUrl = URL.createObjectURL(blob);
      this.requestUpdate();
    } catch {
      // A blob source that fails is a cell with no picture, never a throw.
    }
  }

  override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed);
    const source = imageCellSource(this.value);
    if (!source || 'url' in source) {
      if (this._blobId !== null) this._release();
      return;
    }
    // Never rejects: `_resolve` catches what the blob source throws.
    if (source.blobId !== this._blobId) void this._resolve(source.blobId);
  }

  override connectedCallback() {
    super.connectedCallback();
    // A cell moved in the DOM was released on its way out: resolve again.
    this.requestUpdate();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._release();
  }

  override render() {
    const source = imageCellSource(this.value);
    if (!source) return nothing;
    if ('url' in source) return html`<img src=${source.url} />`;
    return this._objectUrl ? html`<img src=${this._objectUrl} />` : nothing;
  }
}

export const imagePropertyConfig = imagePropertyModelConfig.createPropertyMeta({
  icon: createIcon('ImageIcon'),
  cellRenderer: {
    view: createFromBaseCellRenderer(ImageCell),
  },
});
