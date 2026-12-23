import {
  type FilterableListItem,
  type FilterableListOptions,
  showPopFilterableList,
} from '@labre/affine-components/filterable-list';
import { ArrowDownIcon } from '@labre/affine-components/icons';
import {
  DocModeProvider,
  TelemetryProvider,
  translateKey,
} from '@labre/affine-shared/services';
import { unsafeCSSVarV2 } from '@labre/affine-shared/theme';
import { SignalWatcher, styleMap, WithDisposable } from '@labre/global/lit';
import { noop } from '@labre/global/utils';
import { TextSelection } from '@labre/std';
import { css, LitElement, nothing } from 'lit';
import { property, query } from 'lit/decorators.js';
import { html } from 'lit/static-html.js';

import type { CodeBlockComponent } from '../..';
import { resolveCodeLanguage } from '../../code-block.js';
import {
  CODE_PLAIN_TEXT_LANGUAGE,
  CODE_SEARCH_FOR_LANGUAGE,
} from '../../translations.js';

/**
 * The list name of the Plain Text entry, which stands for `language: null`
 * (#417). A colon never appears in a shiki language id, so it cannot collide
 * with one, and no query starting with a letter matches it by name. It lives
 * in the list and its persisted order only, never in the model.
 */
const PLAIN_TEXT_ITEM_NAME = ':plain-text';

function languageOf(item: FilterableListItem): string | null {
  return item.name === PLAIN_TEXT_ITEM_NAME ? null : item.name;
}

/**
 * The picker's recently-used order: list names (language ids and the Plain
 * Text sentinel), most recent first. Only the ORDER is remembered (#880): the
 * list is always the host's `CodeBlockConfigExtension.langs`, so an id stored
 * under another configuration is ignored, never offered. The key used to hold
 * the whole list and, when present, replaced the host's languages with it, so
 * the picker offered languages the block could not highlight; that legacy key
 * is ignored, and removed on the next write.
 */
const RECENT_LANGUAGES_KEY = 'labre:code-block:recent-langs';
const LEGACY_LANG_LIST_KEY = 'blocksuite:code-block:lang-list';

// Storage can be unavailable (a sandboxed frame throws on access) or hold
// anything: the degraded path is the host's order, nothing remembered.
function readRecentLanguages(): string[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(RECENT_LANGUAGES_KEY) ?? '[]'
    );
    if (!Array.isArray(stored)) return [];
    return stored.filter((name): name is string => typeof name === 'string');
  } catch {
    return [];
  }
}

function rememberLanguage(name: string): void {
  const recent = [name, ...readRecentLanguages().filter(n => n !== name)];
  try {
    localStorage.setItem(RECENT_LANGUAGES_KEY, JSON.stringify(recent));
    localStorage.removeItem(LEGACY_LANG_LIST_KEY);
  } catch {
    // Not remembered; the pick itself is already in the store.
  }
}

export class LanguageListButton extends WithDisposable(
  SignalWatcher(LitElement)
) {
  static override styles = css`
    .lang-button {
      display: flex;
      gap: 4px;
      padding: 2px 4px;
      height: 28px;
    }

    .lang-button:hover {
      background: ${unsafeCSSVarV2('layer/background/hoverOverlay')};
    }

    .lang-button[hover] {
      background: ${unsafeCSSVarV2('layer/background/hoverOverlay')};
    }

    .lang-button-icon {
      display: flex;
      align-items: center;
      color: ${unsafeCSSVarV2('icon/primary')};

      svg {
        height: 16px;
        width: 16px;
      }
    }
  `;

  private _abortController?: AbortController;

  private readonly _clickLangBtn = () => {
    if (this.blockComponent.store.readonly) return;
    if (this._abortController) {
      // Close the language list if it's already opened.
      this._abortController.abort();
      return;
    }
    this._abortController = new AbortController();
    this._abortController.signal.addEventListener('abort', () => {
      this.onActiveStatusChange(false);
      this._abortController = undefined;
    });
    this.onActiveStatusChange(true);

    const options: FilterableListOptions = {
      placeholder: translateKey(
        this.blockComponent.std,
        ...CODE_SEARCH_FOR_LANGUAGE
      ),
      onSelect: item => {
        const sortedBundledLanguages = this._sortedBundledLanguages;
        const index = sortedBundledLanguages.indexOf(item);
        if (index !== -1) {
          sortedBundledLanguages.splice(index, 1);
          sortedBundledLanguages.unshift(item);
        }
        rememberLanguage(item.name);
        const { store, model } = this.blockComponent;
        // The button is disabled on a readonly store, but a list opened
        // before the store turned readonly can still fire.
        if (store.readonly) return;
        const language = languageOf(item);
        // An unchanged write would push an empty undo entry.
        if (model.props.language === language) return;
        store.captureSync();
        store.updateBlock(model, { language });

        const std = this.blockComponent.std;
        const mode =
          std.getOptional(DocModeProvider)?.getEditorMode() ?? 'page';
        const telemetryService = std.getOptional(TelemetryProvider);
        if (!telemetryService) return;
        telemetryService.track('codeBlockLanguageSelect', {
          page: mode,
          segment: 'code block',
          module: 'language selector',
          control: item.name,
        });
      },
      onEscape: () => {
        const { selection, range } = this.blockComponent.std;
        const caret = selection.find(TextSelection);
        if (caret) range.syncTextSelectionToRange(caret);
      },
      // Against the resolved id, so a block stored as `'TypeScript'` or
      // with an unknown language still marks its entry (Plain Text for the
      // latter).
      active: item =>
        languageOf(item) ===
        (resolveCodeLanguage(
          this.blockComponent.model.props.language,
          this.blockComponent.langs
        )?.id ?? null),
      items: this._sortedBundledLanguages,
    };

    showPopFilterableList({
      options,
      referenceElement: this._langButton,
      container: this.blockComponent.host,
      abortController: this._abortController,
      // stacking-context(editor-host)
      portalStyles: {
        zIndex: 'var(--affine-z-index-popover)',
      },
    });
  };

  private _sortedBundledLanguages: FilterableListItem[] = [];

  override connectedCallback(): void {
    super.connectedCallback();

    const plainText: FilterableListItem = {
      label: translateKey(this.blockComponent.std, ...CODE_PLAIN_TEXT_LANGUAGE),
      name: PLAIN_TEXT_ITEM_NAME,
      aliases: ['plain', 'text', 'plaintext', 'txt', 'none'],
    };
    const languages: FilterableListItem[] = [
      plainText,
      ...this.blockComponent.langs.map(lang => ({
        label: lang.name,
        name: lang.id,
        aliases: lang.aliases,
      })),
    ];
    // Recently used first, the rest in the host's order (the sort is stable).
    const rank = new Map(readRecentLanguages().map((name, i) => [name, i]));
    const rankOf = (item: FilterableListItem) =>
      rank.get(item.name) ?? rank.size;
    this._sortedBundledLanguages = languages.sort(
      (a, b) => rankOf(a) - rankOf(b)
    );
  }

  override render() {
    const textStyles = styleMap({
      fontFamily: 'Inter',
      fontSize: 'var(--affine-font-xs)',
      fontStyle: 'normal',
      fontWeight: '500',
      lineHeight: '20px',
      padding: '0 4px',
    });

    return html`<icon-button
      class="lang-button"
      data-testid="lang-button"
      width="auto"
      .text=${html`<div style=${textStyles}>
        ${this.blockComponent.languageName$.value}
      </div>`}
      height="24px"
      @click=${this._clickLangBtn}
      ?disabled=${this.blockComponent.store.readonly}
    >
      <span class="lang-button-icon" slot="suffix">
        ${!this.blockComponent.store.readonly ? ArrowDownIcon : nothing}
      </span>
    </icon-button> `;
  }

  @query('.lang-button')
  private accessor _langButton!: HTMLElement;

  @property({ attribute: false })
  accessor blockComponent!: CodeBlockComponent;

  @property({ attribute: false })
  accessor onActiveStatusChange: (active: boolean) => void = noop;
}
