import {
  DeleteIcon,
  InvisibleIcon,
  PlusIcon,
  ViewIcon,
} from '@blocksuite/icons/lit';
import type {
  ChromeWording,
  TranslationParams,
} from '@labre/affine-shared/services';
import { css, html, nothing, type TemplateResult } from 'lit';

import type { ChartSettings } from './define.js';
import {
  CHART_NUMBER_ADD_DESCRIPTION,
  CHART_NUMBER_ADD_TARGET,
  CHART_NUMBER_ADD_UNIT,
  CHART_NUMBER_DELETE_DESCRIPTION,
  CHART_NUMBER_DELETE_TARGET,
  CHART_NUMBER_DELETE_UNIT,
  CHART_NUMBER_DESCRIPTION,
  CHART_NUMBER_HIDE_DESCRIPTION,
  CHART_NUMBER_HIDE_TARGET,
  CHART_NUMBER_HIDE_UNIT,
  CHART_NUMBER_ROWS,
  CHART_NUMBER_SHOW_DESCRIPTION,
  CHART_NUMBER_SHOW_TARGET,
  CHART_NUMBER_SHOW_UNIT,
  CHART_NUMBER_TARGET,
  CHART_NUMBER_TARGET_INVALID,
  CHART_NUMBER_TARGET_OF,
  CHART_NUMBER_TOOLS,
  CHART_NUMBER_UNIT,
} from './number-display-translations.js';
import { formatThresholdValue, parseThresholdValue } from './threshold-form.js';

export type NumberDisplay = NonNullable<ChartSettings['numberDisplay']>;
export type NumberPart = 'description' | 'target' | 'unit';

/** The engine's limits (ADR 0064, "Number chart presentation"). */
export const NUMBER_DESCRIPTION_MAX = 240;
export const NUMBER_UNIT_MAX = 24;

type PartSpec = {
  hide: 'hideDescription' | 'hideTarget' | 'hideUnit';
  max: number;
  name: ChromeWording;
  add: ChromeWording;
  hideLabel: ChromeWording;
  showLabel: ChromeWording;
  remove: ChromeWording;
};

const PARTS: Record<NumberPart, PartSpec> = {
  target: {
    hide: 'hideTarget',
    max: NUMBER_UNIT_MAX,
    name: CHART_NUMBER_TARGET,
    add: CHART_NUMBER_ADD_TARGET,
    hideLabel: CHART_NUMBER_HIDE_TARGET,
    showLabel: CHART_NUMBER_SHOW_TARGET,
    remove: CHART_NUMBER_DELETE_TARGET,
  },
  unit: {
    hide: 'hideUnit',
    max: NUMBER_UNIT_MAX,
    name: CHART_NUMBER_UNIT,
    add: CHART_NUMBER_ADD_UNIT,
    hideLabel: CHART_NUMBER_HIDE_UNIT,
    showLabel: CHART_NUMBER_SHOW_UNIT,
    remove: CHART_NUMBER_DELETE_UNIT,
  },
  description: {
    hide: 'hideDescription',
    max: NUMBER_DESCRIPTION_MAX,
    name: CHART_NUMBER_DESCRIPTION,
    add: CHART_NUMBER_ADD_DESCRIPTION,
    hideLabel: CHART_NUMBER_HIDE_DESCRIPTION,
    showLabel: CHART_NUMBER_SHOW_DESCRIPTION,
    remove: CHART_NUMBER_DELETE_DESCRIPTION,
  },
};

/** Reading order: what follows the number on its line, then what sits under it. */
const ORDER: readonly NumberPart[] = ['target', 'unit', 'description'];

/**
 * Any run of white space, line breaks included (a paste may carry some):
 * matches each gap of "a \n\t b", nothing in "ab".
 * https://regex101.com/?regex=%5Cs%2B&testString=a%20%0A%09%20b
 */
const SPACES = /\s+/g;

/** Undefined and `false` fields dropped, an empty object dropped: a hide is stored `true` or not at all. */
export function patchNumberDisplay(
  display: NumberDisplay | undefined,
  patch: Partial<NumberDisplay>
): NumberDisplay | undefined {
  const kept = Object.entries({ ...display, ...patch }).filter(
    ([, value]) => value !== undefined && value !== false
  );
  return kept.length ? (Object.fromEntries(kept) as NumberDisplay) : undefined;
}

/** The settings with `display` in place, the key absent when there is none. */
export function withNumberDisplay(
  settings: ChartSettings,
  display: NumberDisplay | undefined
): ChartSettings {
  const { numberDisplay: _previous, ...rest } = settings;
  return (
    display ? { ...rest, numberDisplay: display } : rest
  ) as ChartSettings;
}

/** A part and its hide flag gone together, so a later add starts visible. */
export const removeNumberPart = (
  display: NumberDisplay | undefined,
  part: NumberPart
) =>
  patchNumberDisplay(display, {
    [part]: undefined,
    [PARTS[part].hide]: undefined,
  });

export const toggleNumberPart = (
  display: NumberDisplay | undefined,
  part: NumberPart
) =>
  patchNumberDisplay(display, {
    [PARTS[part].hide]: !display?.[PARTS[part].hide],
  });

/**
 * A part as typed in place: text on one line within its limit, a target
 * strictly positive and finite (French decimals included); an empty entry
 * removes the part. `invalid` when the target cannot be read.
 */
export function commitNumberPart(
  display: NumberDisplay | undefined,
  part: NumberPart,
  typed: string
): { display: NumberDisplay | undefined } | 'invalid' {
  const text = typed.replace(SPACES, ' ').trim();
  if (!text) return { display: removeNumberPart(display, part) };
  if (part !== 'target') {
    return {
      display: patchNumberDisplay(display, {
        [part]: text.slice(0, PARTS[part].max),
      }),
    };
  }
  const target = parseThresholdValue(text);
  if (target === undefined || target <= 0) return 'invalid';
  return { display: patchNumberDisplay(display, { target }) };
}

type NumberDisplayContext = {
  /** The computed figure, formatted: never editable. */
  value: string;
  rows: number;
  display: NumberDisplay | undefined;
  editable: boolean;
  say: (wording: ChromeWording, params?: TranslationParams) => string;
  locale: string;
  /** A part added but not stored yet: an empty field until it is confirmed. */
  adding: NumberPart | undefined;
  setAdding: (part: NumberPart | undefined) => void;
  /** The part whose entry cannot be read, the focus kept in it. */
  invalid: NumberPart | undefined;
  setInvalid: (part: NumberPart | undefined) => void;
  /**
   * Writes what `change` makes of the display stored at that moment, not
   * the rendered one: two gestures before a render must not undo each other.
   */
  update: (
    change: (display: NumberDisplay | undefined) => NumberDisplay | undefined
  ) => void;
  /** Moves the focus to `selector` once the next render is in. */
  focus: (selector: string) => void;
};

const fieldSelector = (part: NumberPart) =>
  `[data-testid="dv-chart-number-${part}"]`;
const addSelector = (part: NumberPart) =>
  `[data-testid="dv-chart-number-add-${part}"]`;

function partText(context: NumberDisplayContext, part: NumberPart) {
  const stored = context.display?.[part];
  if (stored === undefined) return '';
  return typeof stored === 'number'
    ? formatThresholdValue(stored, context.locale, true)
    : stored;
}

const isShown = (context: NumberDisplayContext, part: NumberPart) =>
  (context.display?.[part] !== undefined &&
    !context.display[PARTS[part].hide]) ||
  (context.editable && context.adding === part);

/** Keys and clipboard stay in the field: the editor around it must not act on them. */
const keep = (event: Event) => event.stopPropagation();

/**
 * One part, edited where it reads (WYSIWYG): the same element, the same
 * type, so focusing it moves nothing. The blur is the one commit point:
 * Enter blurs a valid entry, Escape restores the text then blurs.
 * `.textContent` is a property binding, so the text Lit last set is `text`,
 * and restoring it keeps Lit and the DOM in step.
 */
function field(context: NumberDisplayContext, part: NumberPart) {
  const text = partText(context, part);
  if (!context.editable) {
    return html`<span
      class="dv-chart-number-part"
      data-part="${part}"
      data-testid="dv-chart-number-${part}"
      >${text}</span
    >`;
  }
  const spec = PARTS[part];
  // Keep the draft on the element across renders. Grouping marks like the
  // comma in "10,000" would otherwise parse as a decimal on blur.
  const onFocus = (event: FocusEvent) => {
    const element = event.currentTarget as HTMLElement;
    const target = context.display?.target;
    const initial =
      part === 'target' && target !== undefined
        ? formatThresholdValue(target, context.locale)
        : text;
    element.dataset.initial = initial;
    if (initial !== text) element.replaceChildren(initial);
  };
  const settle = (element: HTMLElement) => {
    delete element.dataset.initial;
    context.setAdding(undefined);
    context.setInvalid(undefined);
    element.replaceChildren(text);
  };
  const onKeydown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (event.isComposing) return;
    const element = event.currentTarget as HTMLElement;
    if (event.key === 'Escape') {
      event.preventDefault();
      settle(element);
      element.blur();
      return;
    }
    if (event.key !== 'Enter') return;
    event.preventDefault();
    if (
      commitNumberPart(context.display, part, element.textContent ?? '') ===
      'invalid'
    ) {
      context.setInvalid(part);
      return;
    }
    element.blur();
  };
  const onBlur = (event: FocusEvent) => {
    const element = event.currentTarget as HTMLElement;
    const typed = element.textContent ?? '';
    const initial = element.dataset.initial;
    settle(element);
    // Escape, a focus visit or an external update should never rewrite data.
    if (initial === undefined || typed === initial || typed === text) return;
    context.update(current => {
      const next = commitNumberPart(current, part, typed);
      return next === 'invalid' ? current : next.display;
    });
  };
  // A paste past the limit is cut where the stored value would be.
  const onInput = (event: Event) => {
    const element = event.currentTarget as HTMLElement;
    if (context.invalid === part) context.setInvalid(undefined);
    const typed = element.textContent ?? '';
    if (typed.length <= spec.max) return;
    element.replaceChildren(typed.slice(0, spec.max));
    getSelection()?.selectAllChildren(element);
    getSelection()?.collapseToEnd();
  };
  return html`<span
    class="dv-chart-number-part"
    data-part="${part}"
    data-testid="dv-chart-number-${part}"
    contenteditable="plaintext-only"
    role="textbox"
    tabindex="0"
    aria-label="${context.say(spec.name)}"
    aria-invalid="${context.invalid === part ? 'true' : nothing}"
    aria-describedby="${context.invalid === part ? 'dv-chart-number-error' : nothing}"
    data-placeholder="${context.say(spec.add)}"
    spellcheck="${part === 'description' ? nothing : 'false'}"
    inputmode="${part === 'target' ? 'decimal' : nothing}"
    .textContent="${text}"
    @keydown="${onKeydown}"
    @focus="${onFocus}"
    @blur="${onBlur}"
    @input="${onInput}"
    @beforeinput="${keep}"
    @paste="${keep}"
    @copy="${keep}"
    @cut="${keep}"
    @pointerdown="${keep}"
    @click="${keep}"
  ></span>`;
}

function iconButton(
  label: string,
  testid: string,
  icon: () => TemplateResult,
  onClick: () => void
) {
  return html`<button
    class="dv-chart-icon"
    data-testid="${testid}"
    aria-label="${label}"
    title="${label}"
    @click="${onClick}"
  >
    ${icon()}
  </button>`;
}

function tool(context: NumberDisplayContext, part: NumberPart) {
  const spec = PARTS[part];
  const display = context.display;
  if (display?.[part] === undefined) {
    return html`<button
      class="dv-chart-link"
      data-testid="dv-chart-number-add-${part}"
      ?disabled="${context.adding === part}"
      @click="${() => {
        context.setAdding(part);
        context.focus(fieldSelector(part));
      }}"
    >
      ${PlusIcon()}${context.say(spec.add)}
    </button>`;
  }
  const hidden = !!display[spec.hide];
  return html`<span class="dv-chart-number-tool" data-part="${part}" data-hidden="${hidden}">
    <span class="dv-chart-number-tool-name">${context.say(spec.name)}</span>
    ${iconButton(
      context.say(hidden ? spec.showLabel : spec.hideLabel),
      `dv-chart-number-toggle-${part}`,
      hidden ? InvisibleIcon : ViewIcon,
      () => context.update(current => toggleNumberPart(current, part))
    )}
    ${iconButton(
      context.say(spec.remove),
      `dv-chart-number-delete-${part}`,
      DeleteIcon,
      () => {
        context.update(current => removeNumberPart(current, part));
        context.focus(addSelector(part));
      }
    )}
  </span>`;
}

/**
 * The row of gestures, laid out whether shown or not so revealing it moves
 * nothing; an unreadable target takes its place with the reason.
 */
function tools(context: NumberDisplayContext) {
  const invalid = context.invalid === 'target';
  return html`<div
    class="dv-chart-number-tools"
    role="group"
    aria-label="${context.say(CHART_NUMBER_TOOLS)}"
    data-testid="dv-chart-number-tools"
    ?data-invalid="${invalid}"
  >
    ${
      invalid
        ? html`<span class="dv-chart-number-error" id="dv-chart-number-error" role="alert"
            >${context.say(CHART_NUMBER_TARGET_INVALID)}</span
          >`
        : ORDER.map(part => tool(context, part))
    }
  </div>`;
}

/**
 * The number in the middle, its target and unit on its line, its
 * description under it. The count stays the engine's; how many rows it read
 * is said to assistive technology and in the help, not on screen.
 */
export function numberDisplayView(context: NumberDisplayContext) {
  const target = isShown(context, 'target');
  const described = isShown(context, 'description');
  return html`<div
    class="dv-chart-number"
    data-testid="dv-chart-number"
    ?data-described="${described}"
    ?data-editable="${context.editable}"
  >
    <p class="dv-chart-number-line">
      <span class="dv-chart-number-value" data-testid="dv-chart-number-value"
        >${context.value}</span
      >
      ${
        target
          ? html`<span class="dv-chart-number-of"
              ><span aria-hidden="true">/</span
              ><span class="dv-chart-sr">${context.say(CHART_NUMBER_TARGET_OF)}</span
              >${field(context, 'target')}</span
            >`
          : nothing
      }
      ${isShown(context, 'unit') ? field(context, 'unit') : nothing}
      <span class="dv-chart-sr" data-testid="dv-chart-number-rows"
        >${context.say(CHART_NUMBER_ROWS, { count: context.rows })}</span
      >
    </p>
    ${
      described
        ? html`<p class="dv-chart-number-description">${field(context, 'description')}</p>`
        : nothing
    }
    ${context.editable ? tools(context) : nothing}
  </div>`;
}

/**
 * One footprint for the number and its wait (`chart-loading.ts` sets the
 * same `data-described` and `data-editable`): 16 + a 48px line + 16, a 20px
 * description and a 28px row of gestures each 4px under it, 44px on touch.
 */
export const numberDisplayStyles = css`
  .dv-chart-number,
  .dv-chart-loading[data-type='number'] {
    --dv-number-height: 80px;
    box-sizing: border-box;
  }
  .dv-chart-number[data-described],
  .dv-chart-loading[data-type='number'][data-described] {
    --dv-number-height: 104px;
  }
  .dv-chart-number[data-editable],
  .dv-chart-loading[data-type='number'][data-editable] {
    --dv-number-height: 112px;
  }
  .dv-chart-number[data-described][data-editable],
  .dv-chart-loading[data-type='number'][data-described][data-editable] {
    --dv-number-height: 136px;
  }

  .dv-chart-loading[data-type='number'] {
    height: var(--dv-number-height);
  }

  .dv-chart-number {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-height: var(--dv-number-height);
    padding: 16px 4px;
    text-align: center;
  }

  .dv-chart-number-line,
  .dv-chart-number-description {
    margin: 0;
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  .dv-chart-number-line {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: baseline;
    column-gap: 8px;
  }

  .dv-chart-number-value {
    font-size: 40px;
    line-height: 48px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  .dv-chart-number-of {
    display: inline-flex;
    align-items: baseline;
    gap: 8px;
  }

  .dv-chart-number-line .dv-chart-number-part,
  .dv-chart-number-of {
    font-size: 20px;
    line-height: 28px;
    font-variant-numeric: tabular-nums;
    color: var(--affine-text-secondary-color);
  }

  .dv-chart-number-description {
    width: 60ch;
    line-height: 20px;
    color: var(--affine-text-secondary-color);
  }

  .dv-chart-number-part[contenteditable] {
    display: inline-block;
    min-width: 2ch;
    border-radius: 4px;
    cursor: text;
    -webkit-user-select: text;
    user-select: text;
  }

  /* Text edited as the editor's (PO recette Islande 2026-12-17): the caret
     and the selection say where the focus is, no ring, no wash, no frame.
     Above the app's and the view's ':focus-visible' rings, which stay on
     every button. */
  .dv-chart .dv-chart-number-part[contenteditable]:focus {
    outline: none;
    background-color: transparent;
  }

  .dv-chart-number-part[contenteditable]:empty::before {
    content: attr(data-placeholder);
    color: var(--affine-placeholder-color);
  }

  .dv-chart-number-part[aria-invalid='true'] {
    box-shadow: inset 0 -2px 0 var(--affine-error-color);
  }

  .dv-chart-number-tools {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 0 12px;
    min-height: 28px;
    opacity: 0;
    transition: opacity 150ms ease;
  }

  .dv-chart-number:hover .dv-chart-number-tools,
  .dv-chart-number:focus-within .dv-chart-number-tools,
  .dv-chart-number-tools[data-invalid] {
    opacity: 1;
  }

  .dv-chart-number-tool {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }

  .dv-chart-number-tool-name {
    padding-inline-end: 2px;
    font-size: var(--affine-font-xs, 12px);
    color: var(--affine-text-secondary-color);
  }

  .dv-chart-number-tool[data-hidden='true'] .dv-chart-number-tool-name {
    color: var(--affine-text-disable-color);
  }

  .dv-chart-number-error {
    font-size: var(--affine-font-xs, 12px);
    line-height: 20px;
    color: var(--affine-error-color);
  }

  .dv-chart-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  @media (hover: hover) {
    .dv-chart-number-part[contenteditable]:hover:not(:focus) {
      background-color: var(--affine-hover-color);
    }
  }

  /* No hover to reveal them: always there, at touch size. */
  @media (hover: none) {
    .dv-chart-number-tools {
      opacity: 1;
    }
  }

  @media (pointer: coarse) {
    .dv-chart-number[data-editable],
    .dv-chart-loading[data-type='number'][data-editable] {
      --dv-number-height: 128px;
    }
    .dv-chart-number[data-described][data-editable],
    .dv-chart-loading[data-type='number'][data-described][data-editable] {
      --dv-number-height: 152px;
    }
    .dv-chart-number-tools {
      min-height: 44px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .dv-chart-number-tools {
      transition: none;
    }
  }
`;
