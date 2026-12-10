---
'@labre/affine-gfx-connector': minor
'@labre/global': minor
---

Hold Shift while drawing a connector, or while dragging the end handle of a selected one, to snap its angle to 15-degree steps (horizontal, vertical, 45 degrees and every step between). The snapped end stays free: it does not attach to a shape under the pointer, and the other end keeps its role, so a typed connector keeps its direction. Quick connect (the arrows around a selected shape) is unchanged. Ported from upstream AFFiNE. New exports: `snapPointToAngle` and `ANGLE_SNAP_STEP_DEGREES` in `@labre/global/gfx` and `getConnectorSnapOrigin` in the connector package.
