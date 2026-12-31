import {
  type OpenDocAction,
  openDocActions,
  OpenDocExtensionIdentifier,
  openDocModeOf,
  type OpenDocTarget,
  translateKey,
} from '@labre/affine-shared/services';
import { isInsideEdgelessEditor } from '@labre/affine-shared/utils';
import type { DisposableGroup } from '@labre/global/disposable';
import { OpenInNewIcon } from '@blocksuite/icons/lit';
import {
  BlockComponent,
  type BlockStdScope,
  EditorHost,
  SurfaceSelection,
} from '@labre/std';
import { MouseButton } from '@labre/std/gfx';
import { html } from 'lit';
import { repeat } from 'lit/directives/repeat.js';

import {
  getDefaultModalRoot,
  type Menu,
  menu,
  type MenuConfig,
  popMenu,
  type PopupTarget,
  popupTargetFromElement,
} from '../context-menu/index.js';
import { isTopOnCanvas } from '../peek/peekable.js';
import { EditorChevronDown } from '../toolbar/index.js';
import { OPEN_DOC_BUTTON } from '../translations.js';

/** Past this many pixels between press and release, it was a drag or a pan. */
const DRAG_THRESHOLD = 5;

/** The « open » dropdown of a floating toolbar; `null` when it would be empty. */
export function renderOpenDocMenu(
  std: BlockStdScope,
  actions: readonly OpenDocAction[]
) {
  if (!actions.length) return null;
  const label = translateKey(std, ...OPEN_DOC_BUTTON);

  return html`
    <editor-menu-button
      .contentPadding="${'8px'}"
      .button=${html`
        <editor-icon-button aria-label=${label} .tooltip=${label}>
          ${OpenInNewIcon()} ${EditorChevronDown}
        </editor-icon-button>
      `}
    >
      <div data-size="small" data-orientation="vertical">
        ${repeat(
          actions,
          action => action.mode,
          ({ mode, label, icon, disabled, run }) => html`
            <editor-menu-action
              data-testid=${mode}
              aria-label=${label}
              ?disabled=${disabled}
              @click=${run}
            >
              ${icon}<span class="label">${label}</span>
            </editor-menu-action>
          `
        )}
      </div>
    </editor-menu-button>
  `;
}

/** The same entries in a `popMenu`, which shows no disabled one. */
export function openDocMenuItems(
  actions: readonly OpenDocAction[]
): MenuConfig[] {
  return actions
    .filter(({ disabled }) => !disabled)
    .map(({ mode, label, icon, run }) =>
      menu.action({ name: label, prefix: icon, testId: mode, select: run })
    );
}

/** Whether the block is the whole selection, on the page or on the canvas. */
const isOnlySelected = ({ std, blockId }: BlockComponent) => {
  const ids = std.selection.value.flatMap(selection =>
    selection.is(SurfaceSelection) ? selection.elements : [selection.blockId]
  );
  return ids.length === 1 && ids[0] === blockId;
};

/** Where the menu opens: under the pointer, or under the element (keyboard). */
const menuTarget = (el: HTMLElement, event: MouseEvent): PopupTarget => {
  const path = event.composedPath().filter(node => node instanceof HTMLElement);
  // The key's event starts from the button that holds the focus, when it is
  // one of the element's.
  const anchor = (isMenuKey(event) && path.includes(el) && path[0]) || el;
  // A preview is an editor inside the editor, scaled and clipped: the menu
  // hangs from the outermost one.
  const host = path.findLast(node => node.matches('editor-host')) ?? el;
  const target = {
    ...popupTargetFromElement(anchor),
    root: getDefaultModalRoot(host),
  };
  if (isMenuKey(event)) return target;
  const rect = new DOMRect(event.clientX, event.clientY, 0, 0);
  return { ...target, targetRect: { getBoundingClientRect: () => rect } };
};

/**
 * The context-menu key: no browser says so, and Chromium calls it a mouse with
 * no button. A Mac's Ctrl+click is a mouse, and a long press a finger or a pen.
 */
const isMenuKey = (event: MouseEvent) =>
  event.type === 'contextmenu' &&
  event.button !== MouseButton.SECONDARY &&
  !event.ctrlKey &&
  !(
    event instanceof PointerEvent &&
    ['touch', 'pen'].includes(event.pointerType)
  );

/**
 * Whether a canvas the event went through prevented it: it prevents every
 * `contextmenu` and answers none, so there the flag says nothing.
 */
const isPreventedByCanvas = (event: MouseEvent) => {
  const path = event.composedPath();
  return path
    .slice(0, event.currentTarget ? path.indexOf(event.currentTarget) : 0)
    .some(node => node instanceof EditorHost && isInsideEdgelessEditor(node));
};

/**
 * Where a press started, and what was selected before it.
 * @internal shared with the database engine.
 */
export interface Press {
  x: number;
  y: number;
  selected: Range | null;
}

/**
 * For `pointerdown`: a Mac's right click then selects the word under it, a
 * selection the reader did not make.
 * @internal
 */
export const pressOf = (event: MouseEvent): Press => {
  const selection = document.getSelection();
  return {
    x: event.clientX,
    y: event.clientY,
    selected:
      selection?.rangeCount && !selection.isCollapsed
        ? selection.getRangeAt(0).cloneRange()
        : null,
  };
};

/**
 * Whether the event ends a drag or a pan, not a click. Enter on a link clicks
 * it with no press, at no position.
 * @internal
 */
export const isDragEnd = (press: Press | null, event: MouseEvent) =>
  !!press &&
  !isMenuKey(event) &&
  !(event.type === 'click' && event.detail === 0) &&
  Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG_THRESHOLD;

/**
 * Whether a right click lands on text the reader selected: the browser's menu
 * copies it. A selection inside one link does not count, nor a reference
 * selected by itself, as a plain click on it does: the range then holds its
 * whole inline element.
 * @internal
 */
export const isOnSelectedText = (press: Press | null, event: MouseEvent) => {
  const selected = press?.selected;
  const path = event.composedPath();
  if (
    event.type !== 'contextmenu' ||
    isMenuKey(event) ||
    !selected ||
    // The press itself dropped the selection.
    document.getSelection()?.isCollapsed !== false ||
    !(path[0] instanceof Node) ||
    !selected.intersectsNode(path[0])
  ) {
    return false;
  }
  return !path.some(
    node =>
      node instanceof Element &&
      node.matches('a, [data-open-doc]') &&
      (node.closest('v-element') ?? node).contains(
        selected.commonAncestorContainer
      )
  );
};

/**
 * Gives the focus back, and the caret with it, unless something took it.
 * @internal
 */
export const focusRestorer = () => {
  const trigger = document.activeElement;
  const selection = document.getSelection();
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
  return () => {
    if (
      !(trigger instanceof HTMLElement) ||
      !trigger.isConnected ||
      document.activeElement !== document.body
    ) {
      return;
    }
    trigger.focus({ preventScroll: true });
    // An editable that takes the focus back puts the caret at its start.
    if (!trigger.isContentEditable) return;
    selection?.removeAllRanges();
    if (range?.startContainer.isConnected) selection?.addRange(range);
  };
};

export interface OpenDocGestures {
  std: BlockStdScope;
  disposables: DisposableGroup;
  /** The page under this event, `null` when the event is not about a page. */
  target: (event: MouseEvent) => OpenDocTarget | null;
  /**
   * Whether the context-menu key is about this element while the focus is on
   * the editor. A block answers by itself: when it is the whole selection.
   */
  focused?: () => boolean;
}

/**
 * The ways to choose how a page opens from what points at it, the same on
 * every reference, link, card and view: the right button or the context-menu
 * key lists the host's modes; Ctrl/Cmd+click and the middle button ask for a
 * new tab, Ctrl/Cmd+Alt+click for a new view. Read-only included. A host that
 * declared no mode has none of them.
 *
 * A plain click stays the element's. A click something inside already answered
 * (`defaultPrevented`) is left alone, and an event answered here goes no
 * further, so that one gesture opens one page.
 */
export function bindOpenDocGestures(
  el: HTMLElement,
  { std, disposables, target, focused }: OpenDocGestures
) {
  if (!std.getOptional(OpenDocExtensionIdentifier)?.declared) return;

  let pressed: Press | null = null;
  let opened: Menu | undefined;
  disposables.add(() => opened?.close());

  const targetOf = (event: MouseEvent) => {
    const [origin] = event.composedPath();
    // A caption being written keeps the browser's menu and its spelling.
    if (
      origin instanceof HTMLInputElement ||
      origin instanceof HTMLTextAreaElement
    ) {
      return null;
    }
    if (el instanceof BlockComponent) {
      const path = event.composedPath();
      const inside = path.slice(0, path.indexOf(el));
      // A web link shown inside a card or a view keeps the browser's gestures.
      if (inside.some(node => node instanceof HTMLAnchorElement && node.href)) {
        return null;
      }
      if (!isMenuKey(event) && !isTopOnCanvas(std, el.model, event)) {
        return null;
      }
    }
    return target(event);
  };

  const claim = (event: MouseEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  const openInMode = (event: MouseEvent) => {
    const mode = event.defaultPrevented ? undefined : openDocModeOf(event);
    const page = mode && targetOf(event);
    if (!page) return;
    if (isDragEnd(pressed, event)) {
      // Nor does the browser follow the `href` of an internal link.
      event.preventDefault();
      return;
    }
    claim(event);
    page.open(mode, event);
  };

  const openMenu = (event: MouseEvent) => {
    // A long press selects text on a touch screen.
    if (event instanceof PointerEvent && event.pointerType === 'touch') return;
    if (event.defaultPrevented && !isPreventedByCanvas(event)) return;
    if (isDragEnd(pressed, event) || isOnSelectedText(pressed, event)) return;
    const page = targetOf(event);
    if (!page) return;
    const items = openDocMenuItems(openDocActions(std, page));
    if (!items.length) return;
    claim(event);
    opened = popMenu(menuTarget(el, event), {
      options: { items, testId: 'open-doc-menu', onClose: focusRestorer() },
    }).menu;
  };

  // Captured: a button inside may keep its presses from the editor.
  disposables.addFromEvent(
    el,
    'pointerdown',
    event => {
      pressed = pressOf(event);
    },
    true
  );
  // The middle button would start the browser's autoscroll.
  disposables.addFromEvent(el, 'mousedown', event => {
    if (event.button === MouseButton.MIDDLE && target(event)) {
      event.preventDefault();
    }
  });
  disposables.addFromEvent(el, 'click', openInMode);
  // `auxclick` is also the right button's.
  disposables.addFromEvent(el, 'auxclick', event => {
    if (event.button === MouseButton.MIDDLE) openInMode(event);
  });
  disposables.addFromEvent(el, 'contextmenu', openMenu);

  // The key's event starts from whatever holds the focus: the editor's root
  // or the page, never a block or a word inside.
  const isFocused =
    focused ?? (() => el instanceof BlockComponent && isOnlySelected(el));
  disposables.addFromEvent(document, 'contextmenu', event => {
    if (isMenuKey(event) && std.event.active && isFocused()) {
      openMenu(event);
    }
  });
}
