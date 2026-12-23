/**
 * The keys typed on a selected table cell before its editor holds the focus
 * (issue #762).
 *
 * A printable key on a selected cell enters the edit mode
 * (`handleCharStartEdit`, `view-presets/table/utils.ts`), but the cell's
 * editor takes the focus a frame later (`afterEnterEditingMode`, called from
 * the table's selection controller in a `requestAnimationFrame`). The keys of
 * a burst (a text expander, dictation, a barcode scanner, Playwright's
 * `keyboard.type`) pressed in between reached no editor and were lost, and
 * the first key alone had already been written to the source. The table now
 * keeps every key of that window in the cell container's draft; the cell's
 * editor takes the whole draft as it opens (`consumeTypingDraft`), and a
 * draft no editor took is written once, as one value, through the `commit`
 * given when it opened (`flush`).
 */
export class TypingDraft {
  private _text: string | undefined;

  private _commit: ((text: string) => void) | undefined;

  /** From the first key until an editor takes the draft or it is written. */
  get pending(): boolean {
    return this._text !== undefined;
  }

  /**
   * Starts a draft with the first key. `commit` writes a draft no editor
   * took; without one (a tag cell, which has no free text to write), such a
   * draft is dropped.
   */
  open(key: string, commit?: (text: string) => void) {
    this._text = key;
    this._commit = commit;
  }

  append(key: string) {
    if (this._text === undefined) return;
    this._text += key;
  }

  /**
   * Drops the last character typed (a code point, so an emoji goes whole,
   * #798). A draft emptied stays pending: the cell's value is still
   * replaced, by an empty one, as a key then Backspace in an editor does.
   */
  backspace() {
    if (this._text === undefined) return;
    this._text = Array.from(this._text).slice(0, -1).join('');
  }

  /** Hands the draft to the cell's editor, once. */
  consume(): string | undefined {
    const text = this._text;
    this._text = undefined;
    this._commit = undefined;
    return text;
  }

  /**
   * Writes, once, a draft no editor took, unless the editor that just opened
   * takes it here (`openOnDraft`).
   */
  flush(openOnDraft?: (text: string) => boolean) {
    const commit = this._commit;
    const text = this.consume();
    if (text === undefined || !commit || openOnDraft?.(text)) return;
    commit(text);
  }
}

// The table cell containers that hold a draft (`pc/cell.ts`,
// `pc-virtual/row/cell.ts`).
const TABLE_CELL_HOST_SELECTOR =
  'dv-table-view-cell-container, affine-database-virtual-cell-container';

/**
 * The draft typed on the table cell `fromElement` renders in, taken once;
 * `undefined` outside a table cell or when nothing was typed. A cell's
 * editor calls it as it opens, before it takes the focus, and replaces its
 * value with the draft, as a first key always has.
 */
export function consumeTypingDraft(fromElement: Element): string | undefined {
  const host = fromElement.closest(TABLE_CELL_HOST_SELECTOR) as {
    draft?: TypingDraft;
  } | null;
  return host?.draft?.consume();
}
