import {
  popMenu,
  popupTargetFromElement,
  WINDOW_PADDING,
} from '@labre/affine-components/context-menu';
import { DatePicker } from '@labre/affine-components/date-picker';
import { DATE_MODE_PAST, formatLocale } from '@labre/affine-shared/services';
import { isDatePast, readDateMode } from '@labre/affine-shared/utils';
import { styleMap } from '@labre/global/lit';
import { createLitPortal } from '@labre/affine-components/portal';
import { IS_MOBILE } from '@labre/global/env';
import { flip, offset, shift } from '@floating-ui/dom';
import { computed, signal } from '@preact/signals-core';
import { format } from 'date-fns/format';
import { html, nothing } from 'lit';

import { BaseCellRenderer } from '../../core/property/index.js';
import { createFromBaseCellRenderer } from '../../core/property/renderer.js';
import { consumeTypingDraft } from '../../core/property/typing-draft.js';
import { createIcon } from '../../core/utils/uni-icon.js';
import {
  dateCellStyle,
  datePickerContainerStyle,
  dateValueContainerStyle,
} from './cell-renderer-css.js';
import { datePropertyModelConfig } from './define.js';

export class DateCell extends BaseCellRenderer<number, number> {
  private _prevPortalAbortController: AbortController | null = null;

  /** The picker opens in a popup: its words and locale are resolved here. */
  private createDatePicker() {
    const datePicker = new DatePicker();
    datePicker.wording = this.wording;
    if (this.chromeStd) datePicker.locale = formatLocale(this.chromeStd);
    return datePicker;
  }

  private readonly openDatePicker = (typed?: Date) => {
    if (
      this._prevPortalAbortController &&
      !this._prevPortalAbortController.signal.aborted
    )
      return;

    this.tempValue$.value = typed;

    this._prevPortalAbortController?.abort();
    const abortController = new AbortController();
    abortController.signal.addEventListener(
      'abort',
      () => {
        // Closed by the cell leaving the DOM: there is no edit to leave.
        if (this.isConnected) this.selectCurrentCell(false);
      },
      { once: true }
    );
    this._prevPortalAbortController = abortController;
    if (IS_MOBILE) {
      const menu = popMenu(popupTargetFromElement(this), {
        options: {
          title: {
            text: this.property.name$.value,
          },
          onClose: () => {
            abortController.abort();
          },
          items: [
            () =>
              html` <div class="${dateValueContainerStyle}">
                ${this.formattedValue$.value}
              </div>`,
            () => {
              const datePicker = this.createDatePicker();
              datePicker.padding = 0;
              datePicker.value = this._shown$.value?.getTime() ?? Date.now();
              datePicker.onChange = (date: Date) => {
                this.tempValue$.value = date;
              };
              datePicker.onClear = () => {
                this.tempValue$.value = null;
              };
              datePicker.onEscape = () => {
                abortController.abort();
              };
              requestAnimationFrame(() => datePicker.focusDateCell());
              return html` <div class="${datePickerContainerStyle}">
                ${datePicker}
              </div>`;
            },
          ],
        },
      });
      abortController.signal.addEventListener('abort', () => menu.close(), {
        once: true,
      });
    } else {
      const root = createLitPortal({
        abortController,
        closeOnClickAway: true,
        computePosition: {
          referenceElement: this,
          placement: 'bottom',
          // Inside the window as far as a calendar can be (product owner:
          // no entry of a menu is ever unreachable): `flip` takes the side
          // with room, `shift` on both axes keeps it from crossing an edge.
          // ponytail: placed once, no `autoUpdate`; with no room on either
          // side it covers the cell it edits, a scroll leaves it behind, and
          // a window shorter than the calendar still cuts its bottom. Give
          // the portal `autoUpdate` and a `size` that scrolls the calendar
          // if a host's short window ever needs more.
          middleware: [
            offset(10),
            flip(),
            shift({ padding: WINDOW_PADDING, crossAxis: true }),
          ],
        },
        template: () => {
          const datePicker = this.createDatePicker();
          datePicker.value = this._shown$.value?.getTime() ?? Date.now();
          datePicker.popup = true;
          datePicker.onClear = () => {
            this.tempValue$.value = null;
          };
          datePicker.onChange = (date: Date) => {
            this.tempValue$.value = date;
          };
          datePicker.onEscape = () => {
            abortController.abort();
          };
          requestAnimationFrame(() => datePicker.focusDateCell());
          return datePicker;
        },
      });
      // TODO: use z-index from variable,
      //       for now the slide-layout-modal's z-index is `1001`
      //       the z-index of popover should be higher than it
      // root.style.zIndex = 'var(--affine-z-index-popover)';
      root.style.zIndex = '1002';
    }
  };

  /** The date picked in this edit: `null` once cleared, `undefined` until
   *  the reader picks one. */
  tempValue$ = signal<Date | null | undefined>();

  format(value?: Date) {
    return value ? format(value, 'yyyy/MM/dd') : '';
  }

  private readonly _shown$ = computed(() => {
    const picked = this.tempValue$.value;
    if (picked !== undefined) return picked ?? undefined;
    const value = this.isEditing$.value ? this.openedValue : this.value;
    return value ? new Date(value) : undefined;
  });

  formattedValue$ = computed(() => this.format(this._shown$.value));

  override afterEnterEditingMode() {
    // A date typed at once on the selected cell (#798) opens the picker on
    // that date: written by the table, it was then overwritten on exit by
    // the stored value the picker had copied into `tempValue$`. Leaving
    // the picker (Escape, a click away) commits it, in one write. A draft
    // that parses as no date is dropped: nothing is written and the picker
    // shows the stored value.
    const draft = this.readonly$.peek() ? undefined : consumeTypingDraft(this);
    const typed =
      draft === undefined
        ? undefined
        : this.property.parseValueFromString(draft)?.value;
    this.openDatePicker(
      typeof typed === 'number' && Number.isFinite(typed)
        ? new Date(typed)
        : undefined
    );
  }

  protected override editedValue() {
    const picked = this.tempValue$.value;
    return picked === undefined ? undefined : { value: picked?.getTime() };
  }

  override beforeExitEditingMode() {
    super.beforeExitEditingMode();
    this._closePicker();
  }

  override disconnectedCallback() {
    try {
      super.disconnectedCallback();
    } finally {
      this._closePicker();
    }
  }

  private _closePicker() {
    // Left here, the date picked would hide the stored one from then on.
    this.tempValue$.value = undefined;
    this._prevPortalAbortController?.abort();
  }

  /**
   * Whether the stored date shows as past (`isDatePast`, ADR 0061): only a
   * due or an expiry date. A property with no mode is never red, unlike a
   * dated mention, so every date column stored before the setting existed
   * looks as it did. Read from stored data whatever the flags say: a colour
   * is content-safe, so core paints it even where the editing chrome is
   * absent.
   */
  past$ = computed(() => {
    const value = this.value$.value;
    if (typeof value !== 'number') return false;
    const mode = readDateMode(this.property.data$.value.mode);
    if (mode === undefined) return false;
    // ponytail: "now" is read when the value or the mode changes, so a cell
    // on screen across midnight turns red at its next change. A day timer
    // if a host ever keeps a table open for days.
    return isDatePast(value, mode, Date.now());
  });

  override render() {
    const past = this.past$.value;
    return html` <div
      class="${dateCellStyle} date"
      data-past=${past}
      title=${past ? this.wording(DATE_MODE_PAST) : nothing}
      style=${styleMap(past ? { color: 'var(--affine-error-color)' } : {})}
    >
      ${this.formattedValue$.value}
    </div>`;
  }
}

export const datePropertyConfig = datePropertyModelConfig.createPropertyMeta({
  icon: createIcon('DateTimeIcon'),
  cellRenderer: {
    view: createFromBaseCellRenderer(DateCell),
  },
});
