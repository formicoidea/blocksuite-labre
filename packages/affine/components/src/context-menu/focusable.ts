import { computed } from '@preact/signals-core';

import { MenuItem } from './item.js';

let serial = 0;

export abstract class MenuFocusable extends MenuItem {
  isFocused$ = computed(() => this.menu.currentFocused$.value === this);

  override connectedCallback() {
    super.connectedCallback();
    this.dataset.focusable = 'true';
    // The focus stays in the menu's search field, which names the highlighted
    // entry by its id (`aria-activedescendant`).
    this.id ||= `affine-menu-entry-${++serial}`;
  }

  override focus() {
    this.menu.focusTo(this);
  }

  abstract onPressEnter(): void;
}
