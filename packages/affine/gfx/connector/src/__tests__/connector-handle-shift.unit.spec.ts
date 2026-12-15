/**
 * Shift on a selected connector's END HANDLE (#843, ported from upstream
 * toeverything/AFFiNE#16056): the dragged end snaps to 15 degree steps around
 * the other end, which is read again on EVERY pointermove — a peer can move
 * the element it is bound to mid-drag, and an origin captured at pointerdown
 * would snap around a stale position. A snapped end is free: no
 * binding is written, so the connector's source stays its source (ADR 0010).
 *
 * The handle is built off its prototype with its collaborators stubbed: what
 * is held here is the pointermove wiring, not the snapping geometry.
 *
 * @vitest-environment happy-dom
 */
import type { ConnectorElementModel } from '@labre/affine-model';
import { DisposableGroup } from '@labre/global/disposable';
import { type IVec, PointLocation } from '@labre/global/gfx';
import { describe, expect, test, vi } from 'vitest';

import { EdgelessConnectorHandle } from '../components/connector-handle.js';

type Connection = { id?: string; position?: IVec };

function mountHandle(source: Connection, target: Connection) {
  let elementX = 0;
  const element = {
    id: 'source-shape',
    getRelativePointLocation(position: IVec) {
      return new PointLocation([
        elementX + position[0] * 100,
        position[1] * 100,
      ]);
    },
  };
  const connector = { source, target } as unknown as ConnectorElementModel;
  const disposables = new DisposableGroup();
  const overlay = {
    clear: vi.fn(),
    renderConnector: vi.fn((point: IVec) => ({ position: point })),
  };
  const handle = Object.create(EdgelessConnectorHandle.prototype) as {
    _capPointerDown: (e: PointerEvent, side: 'source' | 'target') => void;
  };
  Object.defineProperties(handle, {
    _disposables: { value: disposables, writable: true },
    connector: { value: connector },
    gfx: {
      value: {
        getElementById: (id: string) => (id === element.id ? element : null),
        viewport: {
          toModelCoordFromClientCoord: ([x, y]: IVec): IVec => [x, y],
        },
      },
    },
    doc: { value: { readonly: false } },
    slots: {
      value: {
        elementResizeStart: { next: vi.fn() },
        elementResizeEnd: { next: vi.fn() },
      },
    },
    connectionOverlay: { value: overlay },
    requestUpdate: { value: vi.fn() },
  });
  handle._capPointerDown(
    { stopPropagation: vi.fn() } as unknown as PointerEvent,
    'target'
  );
  return {
    connector,
    overlay,
    disposables,
    moveElementTo: (x: number) => (elementX = x),
  };
}

function pointerMove(x: number, y: number, shiftKey: boolean) {
  const event = new Event('pointermove') as PointerEvent;
  Object.defineProperties(event, {
    x: { value: x },
    y: { value: y },
    shiftKey: { value: shiftKey },
  });
  document.dispatchEvent(event);
}

describe('EdgelessConnectorHandle shift snapping', () => {
  test('reads the opposite endpoint position on each pointermove when shift is held', () => {
    const { connector, overlay, disposables, moveElementTo } = mountHandle(
      { id: 'source-shape', position: [0, 0] },
      { position: [100, 0] }
    );

    // Move the opposite bound element during the drag, simulating a remote edit.
    moveElementTo(200);
    pointerMove(300, 5, true);

    expect(connector.target.position![0]).toBeCloseTo(
      200 + Math.hypot(100, 5),
      6
    );
    expect(connector.target.position![1]).toBeCloseTo(0, 6);
    // a snapped end is free, and nothing else is highlighted or bound
    expect(connector.target.id).toBeUndefined();
    expect(overlay.clear).toHaveBeenCalled();
    expect(overlay.renderConnector).not.toHaveBeenCalled();
    // the other end is left exactly as it was: no swap, no rebind
    expect(connector.source).toEqual({ id: 'source-shape', position: [0, 0] });

    disposables.dispose();
  });

  test('without shift the end goes through the overlay as before', () => {
    const { connector, overlay, disposables } = mountHandle(
      { id: 'source-shape', position: [0, 0] },
      { position: [100, 0] }
    );

    pointerMove(300, 5, false);

    expect(overlay.renderConnector).toHaveBeenCalledWith(
      [300, 5],
      ['source-shape']
    );
    expect(connector.target.position).toEqual([300, 5]);

    disposables.dispose();
  });
});
