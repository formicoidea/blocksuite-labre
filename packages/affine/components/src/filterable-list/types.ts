import type { TemplateResult } from 'lit';

export interface FilterableListItem<Props = unknown> {
  name: string;
  label?: string;
  icon?: TemplateResult;
  aliases?: string[];
  props?: Props;
}

export interface FilterableListOptions<Props = unknown> {
  placeholder?: string;
  items: FilterableListItem<Props>[];
  active?: (item: FilterableListItem) => boolean;
  onSelect: (item: FilterableListItem) => void;
  /**
   * The list was closed by a pick (after `onSelect`) or by Escape, not by a
   * click away: the opener takes the focus back.
   */
  onClose?: () => void;
}
