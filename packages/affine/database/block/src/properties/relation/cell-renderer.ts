import {
  menu,
  type MenuConfig,
  popMenu,
  popupTargetFromElement,
} from '@labre/affine-components/context-menu';
import {
  BaseCellRenderer,
  consumeTypingDraft,
  createFromBaseCellRenderer,
  createIcon,
  type PropertyMetaConfig,
} from '@labre/affine-database-engine';
import { DOC_UNTITLED } from '@labre/affine-shared/services';
import { html, nothing } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import {
  DATABASE_RELATION_LOADING,
  DATABASE_RELATION_NO_ACCESS,
  DATABASE_RELATION_NO_ROWS,
  DATABASE_RELATION_SEARCH,
} from '../../translations.js';
import {
  relationCellStyle,
  relationChipMutedStyle,
  relationChipStyle,
  relationPickerInfoStyle,
} from './cell-renderer-css.js';
import { relationPropertyModelConfig } from './define.js';
import {
  readRelationLinks,
  type RelationHost,
  relationHostOfView,
  type RelationPropertyData,
  relationTargetOf,
  type RelationValue,
  toggleRelationLink,
} from './host.js';
import { relationSettings } from './menu.js';

const infoItem =
  (text: string): MenuConfig =>
  () =>
    html`<div class="${relationPickerInfoStyle}" role="status">${text}</div>`;

/**
 * The cell of a `relation` column (ADR 0062): the linked pages as chips,
 * each opening its row through the host; in edit mode (Enter on the
 * selected cell, a key typed on it, or a double click) a menu of the
 * target source's rows, searchable by typing (the keys typed on the
 * selected cell are its first search, `consumeTypingDraft`), walked with
 * the arrows, picked with Enter. A "1 page" column replaces its link and
 * closes the menu; otherwise each pick toggles a link and the menu stays
 * open. A link the rows do not list (a page this reader cannot see, or
 * gone) heads the menu, picked, so it can be unlinked.
 *
 * Without the host seam, or before a target is chosen, the cell shows its
 * `docId`s as neutral chips and never enters edit mode.
 */
export class RelationCell extends BaseCellRenderer<
  RelationValue | undefined,
  string[],
  RelationPropertyData
> {
  private closePicker?: () => void;

  get host(): RelationHost | undefined {
    return relationHostOfView(this.view);
  }

  private get targetSourceId(): string | undefined {
    return relationTargetOf(this.property.data$.value);
  }

  override beforeEnterEditMode(): boolean {
    return !this.readonly && !!this.host && !!this.targetSourceId;
  }

  override afterEnterEditingMode() {
    // Taken even when a picker is already open: a draft left behind would
    // be dropped anyway (`freeText: false`), never written.
    const draft = consumeTypingDraft(this);
    if (!this.closePicker) this.popPicker(draft);
  }

  override beforeExitEditingMode() {
    const close = this.closePicker;
    this.closePicker = undefined;
    // The views exit inside their selection change; the menu's own close
    // reaches back into it (`onClose`), so it waits for the next frame.
    if (close) requestAnimationFrame(close);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    // No exit comes with the DOM: the picker would outlive its cell.
    this.beforeExitEditingMode();
  }

  private readonly toggle = (docId: string) => {
    const limitOne = this.property.data$.value.limit === 'one';
    this.valueSetImmediate(toggleRelationLink(this.value, docId, limitOne));
  };

  private popPicker(search?: string) {
    const host = this.host;
    const sourceId = this.targetSourceId;
    if (!host || !sourceId) return;
    const rows$ = host.rows$(sourceId);
    const say = this.wording;
    const untitled = say(DOC_UNTITLED);
    const handler = popMenu(popupTargetFromElement(this), {
      options: {
        title: { text: this.property.name$.value },
        search: { placeholder: say(DATABASE_RELATION_SEARCH) },
        testId: 'relation-picker',
        onClose: () => {
          this.closePicker = undefined;
          if (this.isEditing$.peek()) this.selectCurrentCell(false);
        },
        items: [
          menu.dynamic(() => {
            const rows = rows$.value;
            if (rows === undefined) {
              return [infoItem(say(DATABASE_RELATION_LOADING))];
            }
            if (
              rows.length === 0 &&
              readRelationLinks(this.value).length === 0
            ) {
              return [infoItem(say(DATABASE_RELATION_NO_ROWS))];
            }
            const limitOne = this.property.data$.value.limit === 'one';
            const linked = new Set(
              readRelationLinks(this.value).map(link => link.docId)
            );
            const listed = new Set(rows.map(row => row.id));
            const stale = [...linked]
              .filter(docId => !listed.has(docId))
              .map(docId =>
                menu.action({
                  name:
                    host.title$(docId).value ||
                    say(DATABASE_RELATION_NO_ACCESS),
                  isSelected: true,
                  multiple: !limitOne,
                  closeOnSelect: false,
                  testId: 'relation-picker-stale',
                  select: () => {
                    this.toggle(docId);
                  },
                })
              );
            const options = rows.map(row =>
              menu.action({
                name: row.title || untitled,
                isSelected: linked.has(row.id),
                multiple: !limitOne,
                closeOnSelect: limitOne,
                testId: 'relation-picker-row',
                select: () => {
                  this.toggle(row.id);
                },
              })
            );
            return [...stale, ...options];
          }),
        ],
      },
    });
    if (search) handler.menu.searchName$.value = search;
    this.closePicker = handler.close;
  }

  private readonly openRow = (docId: string) => (event: Event) => {
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
    }
    event.stopPropagation();
    this.host?.openRow(docId);
  };

  private renderChip(docId: string, host: RelationHost | undefined) {
    const title = host?.title$(docId).value;
    if (!host || title === undefined) {
      const text = host ? this.wording(DATABASE_RELATION_NO_ACCESS) : docId;
      return html`<span
        class="${relationChipStyle} ${relationChipMutedStyle}"
        data-testid="relation-chip"
        >${text}</span
      >`;
    }
    return html`<span
      class="${relationChipStyle}"
      role="link"
      tabindex="0"
      data-testid="relation-chip"
      @click="${this.openRow(docId)}"
      @keydown="${this.openRow(docId)}"
      >${title || this.wording(DOC_UNTITLED)}</span
    >`;
  }

  override render() {
    const links = readRelationLinks(this.value);
    const host = this.host;
    return html`<div class="${relationCellStyle}">
      ${
        links.length
          ? repeat(
              links,
              link => link.docId,
              link => this.renderChip(link.docId, host)
            )
          : nothing
      }
    </div>`;
  }
}

/**
 * The `relation` column a hosted source whose rows are documents offers
 * (ADR 0062): listed in its `getPropertyMetas`, answered from
 * `propertyMetaGet('relation')`. The inline database never offers it.
 */
const relationMeta = relationPropertyModelConfig.createPropertyMeta({
  icon: createIcon('DualLinkIcon'),
  cellRenderer: {
    view: createFromBaseCellRenderer(RelationCell),
  },
});

// Typed as the meta a source's `propertyMetaGet` returns, so a host returns
// it as is; its settings join the property menu through `config.menu`.
export const hostedRelationColumnConfig = {
  ...relationMeta,
  config: { ...relationMeta.config, menu: relationSettings },
} as PropertyMetaConfig;
