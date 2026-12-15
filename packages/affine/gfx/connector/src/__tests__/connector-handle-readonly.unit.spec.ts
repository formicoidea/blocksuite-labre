/**
 * #855 — the connector handle's end and curve-midpoint drags on a readonly
 * store.
 *
 * Both drags write the connector through its `@field()` setters
 * (`connector.source` / `.target`, `connector.curveControlPoint`), and that
 * setter writes the Y.Map with no readonly check of its own. Before the fix,
 * `_capPointerDown` and `_startCurveMidpointDrag` never looked at
 * `store.readonly`: on a readonly document the drag started, the snap preview
 * showed and every pointermove WROTE the dragged end or the control point.
 * The segment drags were already guarded; these two were not.
 *
 * Pinned here: on a readonly store a pointerdown on either handle starts no
 * gesture (no resize slot, no listener) and a following pointermove writes
 * nothing; on a writable store the same drag still writes. The handle is built
 * off its prototype with its collaborators stubbed, like
 * `connector-handle-shift.unit.spec.ts`: the connector records every write its
 * setters receive, which is exactly what reached the document before.
 *
 * @vitest-environment happy-dom
 */
import type { ConnectorElementModel } from '@labre/affine-model';
import { DisposableGroup } from '@labre/global/disposable';
import type { IVec } from '@labre/global/gfx';
import { describe, expect, test, vi } from 'vitest';

import { EdgelessConnectorHandle } from '../components/connector-handle.js';

type Handle = {
  _capPointerDown: (e: PointerEvent, side: 'source' | 'target') => void;
  _startCurveMidpointDrag: (e: PointerEvent) => void;
};

/** Any point away from both ends: where the pointer moves to. */
const MOVE_TO: IVec = [300, 5];

function mountHandle(readonly: boolean) {
  const writes: string[] = [];
  const stored: Record<string, unknown> = {
    source: { position: [0, 0] },
    target: { position: [1, 0] },
    curveControlPoint: undefined,
  };
  const connector = Object.create(
    null,
    Object.fromEntries(
      Object.keys(stored).map(key => [
        key,
        {
          get: () => stored[key],
          set: (value: unknown) => {
            writes.push(key);
            stored[key] = value;
          },
        },
      ])
    )
  ) as ConnectorElementModel;
  const disposables = new DisposableGroup();
  const slots = {
    elementResizeStart: { next: vi.fn() },
    elementResizeEnd: { next: vi.fn() },
  };
  const handle = Object.create(EdgelessConnectorHandle.prototype) as Handle;
  Object.defineProperties(handle, {
    _disposables: { value: disposables, writable: true },
    _bindEvent: { value: vi.fn() },
    connector: { value: connector },
    doc: { value: { readonly, captureSync: vi.fn() } },
    gfx: {
      value: {
        getElementById: () => null,
        viewport: {
          toModelCoordFromClientCoord: ([x, y]: IVec): IVec => [x, y],
        },
      },
    },
    slots: { value: slots },
    connectionOverlay: {
      value: {
        clear: vi.fn(),
        renderConnector: vi.fn((point: IVec) => ({ position: point })),
      },
    },
    requestUpdate: { value: vi.fn() },
  });
  const pointerDown = { stopPropagation: vi.fn() } as unknown as PointerEvent;
  return { handle, writes, slots, disposables, pointerDown };
}

function pointerMove([x, y]: IVec) {
  const event = new Event('pointermove') as PointerEvent;
  Object.defineProperties(event, {
    x: { value: x },
    y: { value: y },
    clientX: { value: x },
    clientY: { value: y },
    shiftKey: { value: false },
  });
  document.dispatchEvent(event);
}

const DRAGS = [
  [
    'an end cap',
    (h: Handle, e: PointerEvent) => h._capPointerDown(e, 'target'),
  ],
  [
    'the curve midpoint',
    (h: Handle, e: PointerEvent) => h._startCurveMidpointDrag(e),
  ],
] as const;

describe('connector handle drags on a readonly store (#855)', () => {
  test.each(DRAGS)('dragging %s writes nothing', (_, start) => {
    const { handle, writes, slots, disposables, pointerDown } =
      mountHandle(true);

    start(handle, pointerDown);
    pointerMove(MOVE_TO);

    expect(writes).toEqual([]);
    expect(slots.elementResizeStart.next).not.toHaveBeenCalled();
    disposables.dispose();
  });

  test.each(DRAGS)('dragging %s still writes when writable', (_, start) => {
    const { handle, writes, slots, disposables, pointerDown } =
      mountHandle(false);

    start(handle, pointerDown);
    pointerMove(MOVE_TO);

    expect(writes).toHaveLength(1);
    expect(slots.elementResizeStart.next).toHaveBeenCalledOnce();
    disposables.dispose();
  });
});
