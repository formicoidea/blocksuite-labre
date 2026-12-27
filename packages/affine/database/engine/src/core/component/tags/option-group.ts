import { menu, type MenuConfig } from '@labre/affine-components/context-menu';
import { html } from 'lit';

import {
  TAG_GROUP_TITLE,
  BOARD_PROPERTY_TO_DO,
  BOARD_PROPERTY_IN_PROGRESS,
  BOARD_PROPERTY_DONE,
  TAG_GROUP_NONE,
} from '../../../translations.js';
import {
  SELECT_OPTION_GROUPS,
  type SelectOptionGroup,
  type SelectTag,
} from '../../logical/type-presets.js';
import type { Wording } from '../../utils/say.js';
import { arrayMove } from '../../utils/wc-dnd/utils/array-move.js';
import { optionHeadingStyle } from './styles-css.js';

const labels = {
  todo: BOARD_PROPERTY_TO_DO,
  doing: BOARD_PROPERTY_IN_PROGRESS,
  done: BOARD_PROPERTY_DONE,
  none: TAG_GROUP_NONE,
};

export const optionHeading = (text: string) =>
  html`<div class="${optionHeadingStyle}" data-testid="option-heading">${text}</div>`;

export function groupChoices(
  current: SelectOptionGroup | undefined,
  say: Wording,
  write: (group: SelectOptionGroup | undefined) => void
): MenuConfig {
  return menu.group({
    items: [
      () => optionHeading(say(TAG_GROUP_TITLE)),
      ...[...SELECT_OPTION_GROUPS, undefined].map(group =>
        menu.action({
          name: say(labels[group ?? 'none']),
          isSelected: group === current,
          testId: 'option-group-' + (group ?? 'none'),
          select: () => {
            if (group !== current) write(group);
          },
        })
      ),
    ],
  });
}

export function changedOption(
  option: SelectTag,
  patch: Partial<SelectTag>
): SelectTag {
  const next = { ...option, ...patch };
  if (next.group === undefined) delete next.group;
  return next;
}

/** One list drives pointer, arrows and Enter. Headings are never choices. */
export function sectionedOptions<T extends SelectTag>(
  options: T[],
  say: Wording
): (T & { heading?: string })[] {
  const sections = new Map<SelectOptionGroup | undefined, T[]>();
  for (const option of options) {
    const group = SELECT_OPTION_GROUPS.find(key => key === option.group);
    const section = sections.get(group);
    if (section) section.push(option);
    else sections.set(group, [option]);
  }
  if (sections.size === 1 && sections.has(undefined)) return options;
  return [...SELECT_OPTION_GROUPS, undefined].flatMap(group =>
    (sections.get(group) ?? []).map((option, i) =>
      i === 0 ? { ...option, heading: say(labels[group ?? 'none']) } : option
    )
  );
}

/** Reordering never recategorises or moves the intervening sections. */
export function moveOption(
  options: SelectTag[],
  from: number,
  to: number,
  single: boolean
) {
  const source = options[from];
  const target = options[to];
  if (!source || !target || from === to) return;
  if (!single) return arrayMove(options, from, to);
  if (source.group !== target.group) return;
  const peers = options.filter(option => option.group === source.group);
  const moved = arrayMove(
    peers,
    peers.findIndex(option => option.id === source.id),
    peers.findIndex(option => option.id === target.id)
  );
  let index = 0;
  return options.map(option =>
    option.group === source.group ? (moved[index++] ?? option) : option
  );
}
