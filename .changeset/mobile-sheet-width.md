---
'@labre/affine-components': patch
---

The mobile bottom sheet of a context menu (a base's property and view menus on a phone) now fits the screen width on a host that sets no global `box-sizing: border-box`: it no longer overflows by 16px, and "Done" and the toggle rows are no longer cut. "Done" is a full 44px touch target.
