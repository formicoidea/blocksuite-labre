import { BlockSuiteError } from '@labre/global/exceptions';

// more than 100% due to the shadow
const leaveToPercent = `calc(100% + 10px)`;

export interface MenuPopper<T extends HTMLElement> {
  element: T;
  dispose: () => void;
  cancel?: () => void;
}

// store active poppers
const popMap = new WeakMap<HTMLElement, Map<string, MenuPopper<HTMLElement>>>();

// the frame an element waits for to slide in
const enterFrames = new WeakMap<HTMLElement, number>();

/** What a leave transition may take beyond its duration before it is given up. */
const LEAVE_GRACE_MS = 50;

function animateEnter(el: HTMLElement) {
  enterFrames.set(
    el,
    requestAnimationFrame(() => {
      el.style.transform = 'translateY(0)';
    })
  );
}
function animateLeave(el: HTMLElement) {
  // Closed before it slid in, it would otherwise come back for good.
  cancelAnimationFrame(enterFrames.get(el) ?? 0);
  el.style.transform = `translateY(${leaveToPercent})`;
}

export function createPopper<T extends keyof HTMLElementTagNameMap>(
  tagName: T,
  reference: HTMLElement,
  options?: {
    /** transition duration in ms */
    duration?: number;
    onDispose?: () => void;
    /**
     * Called the moment the popper starts closing, before its leave
     * transition. `onDispose` waits for `transitionend`, and whoever asks
     * "is a menu open?" in between must already hear no.
     */
    onClose?: () => void;
    setProps?: (ele: HTMLElementTagNameMap[T]) => void;
  }
): MenuPopper<HTMLElementTagNameMap[T]> {
  const duration = options?.duration ?? 230;

  if (!popMap.has(reference)) popMap.set(reference, new Map());
  const elMap = popMap.get(reference);
  // if there is already a popper, cancel leave transition and apply enter transition
  if (elMap && elMap.has(tagName)) {
    const popper = elMap.get(tagName);
    if (popper) {
      popper.cancel?.();
      // The cached element is handed back with the DOM it rendered the LAST
      // time it opened, and a menu whose content depends on anything but its
      // own properties never recomputes it. The senior rows do: an
      // `EdgelessCommandMenu` ranks its buttons by command usage, read per
      // render precisely so the row reflects what the user did this morning —
      // and the PO's recette of 2026-09-15 found that a command that had just
      // earned its seat (`uml.importXmi`, one import in) only appeared after a
      // reload, because reopening the row re-showed yesterday's DOM.
      //
      // One update per reopen, requested from the toggle and not from a render,
      // so there is no loop: Lit coalesces it into the next microtask and the
      // menu's own `render()` is what reads the measure again.
      (
        popper.element as Partial<{ requestUpdate: () => void }>
      ).requestUpdate?.();
      animateEnter(popper.element);
      return popper as MenuPopper<HTMLElementTagNameMap[T]>;
    }
  }

  const clipWrapper = document.createElement('div');
  const menu = document.createElement(tagName);
  options?.setProps?.(menu);
  clipWrapper.append(menu);
  if (!reference.shadowRoot) {
    throw new BlockSuiteError(
      BlockSuiteError.ErrorCode.ValueNotExists,
      'reference must be a shadow root'
    );
  }
  reference.shadowRoot.append(clipWrapper);

  // apply enter transition
  menu.style.transition = `all ${duration}ms ease`;
  animateLeave(menu);
  animateEnter(menu);

  Object.assign(clipWrapper.style, {
    height: '100px',
    pointerEvents: 'none',
    position: 'absolute',
    overflow: 'hidden',
    width: '100%',
    maxWidth: '100%',
    boxSizing: 'border-box',
    left: '0px',
    bottom: '100%',
    display: 'flex',
    alignItems: 'end',
  });

  Object.assign(menu.style, {
    width: '100%',
    marginLeft: '30px',
    maxWidth: 'calc(100% - 60px)',
    bottom: '0%',
    pointerEvents: 'auto',
  });
  let leaveTimer: ReturnType<typeof setTimeout> | undefined;
  const cancelLeave = () => {
    clearTimeout(leaveTimer);
    menu.removeEventListener('transitionend', remove);
  };
  const remove = () => {
    cancelLeave();
    // Already gone, and its place perhaps taken by a newer one.
    if (popMap.get(reference)?.get(tagName) !== popper) return;
    clipWrapper.remove();
    menu.remove();
    popMap.get(reference)?.delete(tagName);
    options?.onDispose?.();
  };

  const popper: MenuPopper<HTMLElementTagNameMap[T]> = {
    element: menu,
    dispose: () => {
      options?.onClose?.();
      // apply leave transition
      animateLeave(menu);
      menu.addEventListener('transitionend', remove, { once: true });
      // No transition ends when none ran: reduced motion, a menu that had not
      // moved yet, or one hidden or detached on its way out.
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(remove, duration + LEAVE_GRACE_MS);
      popper.cancel = cancelLeave;
    },
  };

  popMap.get(reference)?.set(tagName, popper);
  return popper;
}
