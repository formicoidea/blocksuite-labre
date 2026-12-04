import { createClipboardDeltaConverter } from '@labre/affine-shared/adapters';
import type { AffineTextAttributes } from '@labre/affine-shared/types';
import type { ServiceProvider } from '@labre/global/di';
import type { DeltaInsert } from '@labre/store';

import { DefaultColumnWidth } from './consts.js';

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/**
 * A cell's text is the reader's prose: in the `text/html` copy it is text,
 * never markup — the five characters HTML reads as syntax are escaped, so
 * "<b>x</b>" pastes as the eight characters it shows and "plain" is unchanged.
 */
function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, char => HTML_ESCAPES[char] ?? char);
}

/**
 * The `text/plain` and `text/html` entries of a copied range of cells, one
 * delta per cell (`undefined` for a cell never written). `configs` is what
 * the clipboard's middlewares would set, `title:<docId>` for each doc, so a
 * doc reference in a cell writes its title as a whole-table copy does.
 *
 * Each cell goes through the inline plain-text matchers, as the clipboard's
 * `text/plain` writes a paragraph: a latex in a cell copies as
 * its words, not as the blank its atom stores (issue #787). The HTML table
 * holds that text escaped: a cell reading "<img onerror=…>" injected markup
 * into whatever the copy was pasted in.
 */
export function cellRangeClipboardItems(
  provider: ServiceProvider,
  configs: Map<string, string>,
  deltas: (DeltaInsert<AffineTextAttributes>[] | undefined)[][]
): { text: string; html: string } {
  const converter = createClipboardDeltaConverter(provider, configs);
  const cells = deltas.map(row =>
    row.map(delta => (delta ? converter.deltaToAST(delta).join('') : ''))
  );
  const text = cells.map(row => row.join('\t')).join('\n');

  const html = `<table style="border-collapse: collapse;">
      <tbody>
        ${cells
          .map(
            row => `
          <tr>
            ${row
              .map(
                cell => `
              <td style="border: 1px solid var(--affine-border-color); padding: 8px 12px; min-width: ${DefaultColumnWidth}px; min-height: 22px;">${escapeHtml(cell)}</td>
            `
              )
              .join('')}
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>`;

  return { text, html };
}
