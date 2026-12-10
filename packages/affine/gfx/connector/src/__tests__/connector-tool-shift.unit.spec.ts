/**
 * Which connector-tool gestures Shift snaps (#843, ported from upstream
 * toeverything/AFFiNE#16056): a connector DRAGGED out of the canvas or a
 * shape, and nothing else. Quick connect (the arrow buttons around a selected
 * shape) follows the pointer without a drag of its own and must keep binding
 * to the shape under it, whatever modifier happens to be held.
 *
 * The tool is built off its prototype with `findTargetByPoint` stubbed: what
 * is held here is the gate in `dragMove`, the snapping itself lives in
 * `connector-snap.unit.spec.ts`.
 */
import type { PointerEventState } from '@labre/std';
import { describe, expect, test, vi } from 'vitest';

import { ConnectorTool } from '../connector-tool.js';

// `ConnectorToolMode` is private to the tool: Dragging is 0, Quick is 1
const DRAGGING = 0;
const QUICK = 1;

function createTool(mode: number) {
  const findTargetByPoint = vi.fn();
  const tool = Object.assign(Object.create(ConnectorTool.prototype), {
    _mode: mode,
    findTargetByPoint,
  }) as ConnectorTool;
  return { tool, findTargetByPoint };
}

const drag = (shift: boolean) =>
  ({ x: 1, y: 2, keys: { shift } }) as unknown as PointerEventState;

describe('ConnectorTool.dragMove shift handling', () => {
  test('passes shift on while dragging a new connector', () => {
    const { tool, findTargetByPoint } = createTool(DRAGGING);

    tool.dragMove(drag(true));

    expect(findTargetByPoint).toHaveBeenCalledWith([1, 2], true);
  });

  test('ignores shift in quick connect mode, which keeps binding to shapes', () => {
    const { tool, findTargetByPoint } = createTool(QUICK);

    tool.dragMove(drag(true));

    expect(findTargetByPoint).toHaveBeenCalledWith([1, 2], false);
  });
});
