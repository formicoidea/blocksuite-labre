import { IS_MOBILE } from '@labre/global/env';
import {
  CheckBoxCheckSolidIcon,
  CheckBoxUnIcon,
  DoneIcon,
} from '@blocksuite/icons/lit';
import type { ReadonlySignal } from '@preact/signals-core';
import { cssVarV2 } from '@toeverything/theme/v2';
import { css, html, type TemplateResult, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { keyed } from 'lit/directives/keyed.js';
import type { ClassInfo } from 'lit-html/directives/class-map.js';
import { ifDefined } from 'lit-html/directives/if-defined.js';

import { MenuFocusable } from './focusable.js';
import type { Menu } from './menu.js';
import type { MenuClass, MenuItemRender } from './types.js';

export type MenuButtonData = {
  content: () => TemplateResult;
  class: ClassInfo;
  select: (ele: HTMLElement) => void | false;
  onHover?: (hover: boolean) => void;
  /**
   * Keep the menu open after the item is selected. Defaults to `true`, which
   * closes the menu — a toggle-like item passes `false` so the reader can flip
   * several switches without reopening the menu each time. `false` also
   * skips `onComplete`, which would close the parent menus of a sub-menu.
   */
  closeOnSelect?: boolean;
  testId?: string;
  /**
   * An entry that holds a state: one of a list of which one is picked
   * (`radio`), or one that is on or off by itself (`checkbox`). Absent, an
   * entry that does something.
   */
  choice?: 'radio' | 'checkbox';
  checked?: () => boolean;
};

/** What an entry is to a screen reader; its check mark is only drawn. */
const describeEntry = (entry: HTMLElement, data: MenuButtonData) => {
  entry.setAttribute(
    'role',
    data.choice ? `menuitem${data.choice}` : 'menuitem'
  );
  if (data.choice) {
    entry.setAttribute('aria-checked', String(data.checked?.() ?? false));
  } else {
    entry.removeAttribute('aria-checked');
  }
};

export class MenuButton extends MenuFocusable {
  static override styles = css`
    .affine-menu-button {
      display: flex;
      width: 100%;
      font-size: 20px;
      cursor: pointer;
      align-items: center;
      padding: 4px;
      gap: 8px;
      border-radius: 4px;
      color: var(--affine-icon-color);
    }

    .affine-menu-button:hover,
    affine-menu-button.active .affine-menu-button {
      background-color: var(--affine-hover-color);
    }

    .affine-menu-button .affine-menu-action-text {
      flex: 1;
      font-size: 14px;
      line-height: 22px;
      color: var(--affine-text-primary-color);
    }

    .affine-menu-button.focused {
      outline: 1px solid
        var(
          --affine-focus-ring-color,
          ${unsafeCSS(cssVarV2.layer.insideBorder.primaryBorder)}
        );
    }

    /*
      A destructive entry reads as one before it is hovered (#677): label and
      icon in the theme's danger colour at rest, the danger background on
      hover or while it holds a popup open, as any row's hover wash does.
    */
    .affine-menu-button.delete-item,
    .affine-menu-button.delete-item .affine-menu-action-text {
      color: var(--affine-error-color);
    }

    .affine-menu-button.delete-item:hover,
    affine-menu-button.active .affine-menu-button.delete-item {
      background-color: var(--affine-background-error-color);
    }

    /*
      An entry whose effect reaches every viewer of the document ("Hide for
      everyone", ADR 0031): the theme's warning tokens, always on, so it reads
      differently from its local twin before it is hovered.
    */
    .affine-menu-button.warning-item,
    .affine-menu-button.warning-item .affine-menu-action-text {
      color: var(--affine-warning-color);
    }

    .affine-menu-button.warning-item:hover {
      background-color: var(--affine-background-warning-color);
    }
  `;

  override connectedCallback() {
    super.connectedCallback();
    this.disposables.addFromEvent(this, 'mouseenter', () => {
      this.data.onHover?.(true);
      this.menu.closeSubMenu();
    });
    this.disposables.addFromEvent(this, 'mouseleave', () => {
      this.data.onHover?.(false);
    });
    this.disposables.addFromEvent(this, 'click', this.onClick);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.data.onHover?.(false);
  }

  onClick() {
    // A kept-open pick does not complete the menu either: a sub-menu's
    // `onComplete` closes its parents, so the column menu closed under a
    // pick one level down whatever `closeOnSelect` said (ADR 0062 recette).
    if (this.data.select(this) === false) return;
    if (this.data.closeOnSelect === false) return;
    this.menu.options.onComplete?.();
    this.menu.close();
  }

  override onPressEnter() {
    this.onClick();
  }

  protected override updated() {
    describeEntry(this, this.data);
  }

  protected override render(): unknown {
    const classString = classMap({
      'affine-menu-button': true,
      focused: this.isFocused$.value,
      ...this.data.class,
    });
    return html` <div
      class="${classString}"
      data-testid=${ifDefined(this.data.testId)}
    >
      ${this.data.content()}
    </div>`;
  }

  @property({ attribute: false })
  accessor data!: MenuButtonData;
}

export class MobileMenuButton extends MenuFocusable {
  static override styles = css`
    .mobile-menu-button {
      display: flex;
      width: 100%;
      cursor: pointer;
      align-items: center;
      font-size: 20px;
      padding: 11px 8px;
      gap: 8px;
      border-radius: 4px;
      color: var(--affine-icon-color);
    }

    .mobile-menu-button .affine-menu-action-text {
      flex: 1;
      color: var(--affine-text-primary-color);
      font-size: 17px;
      line-height: 22px;
    }

    .mobile-menu-button.delete-item {
      color: var(--affine-error-color);
    }

    .mobile-menu-button.delete-item .affine-menu-action-text {
      color: var(--affine-error-color);
    }
  `;

  override connectedCallback() {
    super.connectedCallback();
    this.disposables.addFromEvent(this, 'click', this.onClick);
  }

  // eslint-disable-next-line sonarjs/no-identical-functions
  onClick() {
    if (this.data.select(this) === false) return;
    if (this.data.closeOnSelect === false) return;
    this.menu.options.onComplete?.();
    this.menu.close();
  }

  override onPressEnter() {
    this.onClick();
  }

  protected override updated() {
    describeEntry(this, this.data);
  }

  protected override render(): unknown {
    const classString = classMap({
      'mobile-menu-button': true,
      focused: this.isFocused$.value,
      ...this.data.class,
    });
    return html` <div
      class="${classString}"
      data-testid=${ifDefined(this.data.testId)}
    >
      ${this.data.content()}
    </div>`;
  }

  @property({ attribute: false })
  accessor data!: MenuButtonData;
}

const renderButton = (data: MenuButtonData, menu: Menu) => {
  if (IS_MOBILE) {
    return html`<mobile-menu-button
      .data="${data}"
      .menu="${menu}"
    ></mobile-menu-button>`;
  }
  return html`<affine-menu-button
    .data="${data}"
    .menu="${menu}"
  ></affine-menu-button>`;
};
export const menuButtonItems = {
  action:
    (config: {
      name: string;
      label?: () => TemplateResult;
      prefix?: TemplateResult;
      postfix?: TemplateResult;
      isSelected?: boolean;
      /** Several entries of the list can be selected at once. */
      multiple?: boolean;
      select: (ele: HTMLElement) => void | false;
      onHover?: (hover: boolean) => void;
      class?: MenuClass;
      hide?: () => boolean;
      closeOnSelect?: boolean;
      testId?: string;
    }) =>
    menu => {
      if (config.hide?.() || !menu.search(config.name)) {
        return;
      }
      const data: MenuButtonData = {
        content: () => {
          return html`
            ${config.prefix}
            <div class="affine-menu-action-text">
              ${config.label?.() ?? config.name}
            </div>
            ${config.postfix ?? (config.isSelected ? DoneIcon() : undefined)}
          `;
        },
        onHover: config.onHover,
        select: config.select,
        closeOnSelect: config.closeOnSelect,
        class: {
          'selected-item': config.isSelected ?? false,
          ...config.class,
        },
        testId: config.testId,
        choice:
          config.isSelected === undefined
            ? undefined
            : config.multiple
              ? 'checkbox'
              : 'radio',
        checked: () => config.isSelected ?? false,
      };
      return renderButton(data, menu);
    },
  checkbox:
    (config: {
      name: string;
      checked: ReadonlySignal<boolean>;
      postfix?: TemplateResult;
      label?: () => TemplateResult;
      select: (checked: boolean) => boolean;
      class?: ClassInfo;
      testId?: string;
    }) =>
    menu => {
      if (!menu.search(config.name)) {
        return;
      }
      const data: MenuButtonData = {
        content: () => html`
          ${
            config.checked.value
              ? CheckBoxCheckSolidIcon({
                  style: `color:var(--affine-primary-color)`,
                })
              : CheckBoxUnIcon()
          }
          <div class="affine-menu-action-text">
            ${config.label?.() ?? config.name}
          </div>
          ${config.postfix}
        `,
        select: () => {
          config.select(config.checked.value);
          return false;
        },
        class: config.class ?? {},
        testId: config.testId,
        choice: 'checkbox',
        checked: () => config.checked.value,
      };
      return html`${keyed(config.name, renderButton(data, menu))}`;
    },
  toggleSwitch:
    (config: {
      name: string;
      on: boolean;
      prefix?: TemplateResult;
      postfix?: TemplateResult;
      label?: () => TemplateResult;
      onChange: (on: boolean) => void;
      class?: ClassInfo;
      testId?: string;
    }) =>
    menu => {
      if (!menu.search(config.name)) {
        return;
      }
      const onChange = (on: boolean) => {
        config.onChange(on);
        // The switch keeps its click from the row, so the menu's container,
        // which gives the focus back to the hidden search field on a click,
        // never sees it; the label's mousedown has taken that focus, and the
        // arrows and Enter, heard only on that field, would go dead.
        menu.focusTo(menu.currentFocused$.peek());
      };

      const data: MenuButtonData = {
        content: () => html`
          ${config.prefix}
          <div class="affine-menu-action-text">
            ${config.label?.() ?? config.name}
          </div>
          <toggle-switch
            .on="${config.on}"
            .onChange="${onChange}"
          ></toggle-switch>
          ${config.postfix}
        `,
        // A click on the row flips the setting; it used to hand back the
        // value the row was built with, so it changed nothing, or undid a
        // flip made on the switch.
        select: () => {
          config.onChange(!config.on);
          return false;
        },
        class: config.class ?? {},
        testId: config.testId,
        choice: 'checkbox',
        checked: () => config.on,
      };
      return html`${keyed(config.name, renderButton(data, menu))}`;
    },
} satisfies Record<string, MenuItemRender<never>>;
