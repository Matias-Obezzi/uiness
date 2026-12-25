# @uiness/dnd

## 0.3.1

### Patch Changes

- 7cf867f: `useSortable`, `useSortableGroups` and `ReorderableGrid` now show a new order right away when the items change outside a drag, such as after adding, removing or sorting them.

## 0.3.0

### Minor Changes

- 525c4e2: `getHandleProps(id, { listItem: true })` for sortables and groups whose whole row is an `<li>`: the row keeps its list item role, with no `role="button"` or `aria-pressed`, so screen readers still count the list and say where the row is. Keyboard, pointer and announcements work as before. Without the option nothing changes.

## 0.2.0

### Minor Changes

- 4fef1b8: New: `activationDelay` and `activationTolerance` start a touch or pen drag on a long press, so a list of handles still scrolls by touch, while a mouse drag starts right away; `haptics` buzzes on pick up and drop; `grid` snaps `useDraggable` to cells; `useDropTarget()` gives a free-dragged element places to land, with `onDrop` and `onDropOn`; and `useDropZone()` takes files dropped from outside the page, with `accept`, `multiple`, `onReject` and a file picker. The options work on every hook.

## 0.1.2

### Patch Changes

- 551698b: The documentation moved to uiness.vercel.app: the package homepage points there, and the README links to the docs and the registry and shows how to add the registry items built on this package with the shadcn CLI.

## 0.1.1

### Patch Changes

- 4096aa3: Stack on the theme's layer scale. The island reads `--z-island`, the toaster `--z-toast` and the drag overlay `--z-drag`, falling back to the values they had before (9999, 9999 and 1000) when the variables are not defined. The island's `zIndex` prop now also takes a string.

## 0.1.0

### Minor Changes

- db13138: Initial release: `useSortable`, `useSortableGroups`, `useDraggable` and `useDragGesture` for React, on top of a framework agnostic core with `dragReducer`, `arrayMove`, `moveItem`, `insertionIndex`, `autoScrollSpeed` and the collision detectors. Every drag runs on Pointer Events or on the keyboard alone, is read out through an `aria-live` region you can rewrite, auto scrolls near the edges of a scrollable ancestor, and puts everything back on escape.
