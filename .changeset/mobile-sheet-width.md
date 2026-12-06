---
'@labre/affine-components': patch
---

The mobile bottom sheet of a context menu (a base's property and view menus on a phone) now fits the screen width on a host that sets no global `box-sizing: border-box`: it no longer overflows by 16px, and "Done" and the toggle rows are no longer cut. "Done" is a full 44px touch target.

The sheet and every light-DOM descendant of it (`mobile-menu *`, `::before`, `::after`) are now drawn in the border box. On a host without a global reset, an item rendered inside a phone sheet that sets both a width and a padding or border becomes narrower by that padding and border.
