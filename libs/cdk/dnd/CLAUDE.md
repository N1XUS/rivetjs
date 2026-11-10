# @rivetjs/cdk/dnd
> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

Drag and drop for collections: react-aria dnd hooks + react-stately dnd states + RAC `useDragAndDrop` / `DropIndicator`. Consumer today: `Tree` (`../tree/dnd.tsx`; RAC also ListBox / GridList / Table — not wired yet).

## Entry points
- `@rivetjs/cdk/dnd` -> `index.tsx`: `useDragAndDrop(options)` → `{ dragAndDropHooks }`, re-exported from `collection.tsx`: `DropIndicator`, `DragAndDropContext`, `DropIndicatorContext`, `useRenderDropIndicator`, `useDndPersistedKeys`, `dropIndicatorRenderProps`, `dropIndicatorRow`, `dragPreviewOf`, `isVirtualDragging`; hooks `useDrag`, `useDrop`, `useDraggableCollection`, `useDraggableItem`, `useDroppableCollection`, `useDroppableItem`, `useDropIndicator`, `ListDropTargetDelegate`, `DragPreview` / `createDragPreviewRenderer`; states `useDraggableCollectionState`, `useDroppableCollectionState` (`../state/draggable-collection.ts`, `../state/droppable-collection.ts`); constants + `isTextDropItem` / `isFileDropItem` / `isDirectoryDropItem`, `DIRECTORY_DRAG_TYPE`; all types (`types.ts`).

## Layout
- `types.ts`, `constants.ts`, `utils.ts` (global dnd state: dragging keys / collection refs, `readFromDataTransfer`, `writeToDataTransfer`), `intl.ts` (generated `// @rivet-locale-table`, every upstream locale)
- `session.ts` — the drag session signal (`session`, `useDragSession`, `isVirtualDragging`; written by `drag-manager.ts`, which re-exports the two readers)
- `drag-manager.ts` — keyboard / screen reader drag session (Tab / Shift+Tab between drop targets, Enter drops, Escape cancels, `ariaHideOutside` with `inert`); `useDragSession()` / `useDragModality()` are signal accessors
- `use-drag.ts`, `use-drop.tsx`, `use-virtual-drop.ts`, `use-auto-scroll.ts`, `drag-preview.tsx`
- `use-draggable-collection.tsx`, `use-draggable-item.ts`, `use-droppable-collection.tsx`, `use-droppable-item.tsx`, `use-drop-indicator.ts`, `drop-target-keyboard-navigation.ts`, `list-drop-target-delegate.ts`
- `collection.tsx` — what a collection imports (UIJS 2026-11-10): RAC `DragAndDrop.tsx` (`DragAndDropContext`, `DropIndicatorContext`, `DropIndicator`, `useRenderDropIndicator`, `useDndPersistedKeys`, `dropIndicatorRenderProps`), drop indicator rows (`afterDropIndicatorKeys`, `dropIndicatorRow`), `dragPreviewOf`, the `DragAndDropHooks` / `DragAndDrop` types; imports no hook module (types only) and reads `session.ts`, never `drag-manager.ts`
- `index.tsx` — RAC `useDragAndDrop.tsx` (`useDragAndDrop` + the hook modules it hands out) + re-exports
- tests: `../tests/tree.browser.test.tsx` "drag and drop" (RAC `test/Tree.test.tsx`), story `../tests-components/tree-dnd.test.ts` (cold keyboard + mouse drags; a mouse drag before any code loaded, Chromium + WebKit: replayed by the runtime, COLD-DND — `docs/guides/resumability.md` "Cold drag and drop")

## Upstream
- react-spectrum 06891de: `packages/react-aria/src/dnd/*`, `packages/react-aria/intl/dnd/*.json`, `packages/react-stately/src/dnd/*`, `packages/react-aria-components/src/{useDragAndDrop,DragAndDrop,Tree}.tsx`, `test/Tree.test.tsx` (Apache-2.0, `../NOTICE`)

## Rules / invariants
- Collections (`../tree/`) import `./collection.tsx`, never `./index.tsx`: Rolldown places a module by static reachability, not use, so an import of `index.tsx` put every hook module (drag manager, drop handling, `intl.ts` strings, `../drop-zone/dnd.ts`) into the Tree's chunk: ui-docs file-tree frames without `dragAndDropHooks` −15.1 KB br first-interaction JS (−2 files); the drag-and-drop frame +0.6 KB br (one more chunk). The hooks reach a collection only through `dragAndDropHooks`.
- Hooks are factories run once in a component body; results are accessors (`isDragging()`, `isDropTarget()`, `aria-*` props that change during a drag are accessors) and DOM event handlers. React re-render dependencies → signals (`draggingKeys`, drop `target`, drag session).
- `useDragAndDrop` merges `options` over the collection's props keeping accessor properties (`withOptions`; a spread would snapshot the Tree's `keyboardDelegate` getter on an empty first collection).
- Element refs are `{ current }` getters over Rivet `ref` signals (`ElementRef`); drop targets / items register in `clientEffect(…, { when: "interaction" })`: nothing runs at load on a resumed page.
- Drop indicators render only while a keyboard drag session runs or while they are the pointer target (`useRenderDropIndicator`, `isHidden`): no indicator markup on the server / first render.
- Drop-indicator row code lives here (`dropIndicatorRow`), handed to collections as `renderRow` (`../collections/components.tsx`): untouched collections carry none.
- `.tsx` for every module importing `@rivetjs/runtime/dom` (server rewrite: `.ts` modules are not rewritten); the drag preview uses `mount` (server form links, throws if called).
- A dropped item receives DOM focus after the collection update (`updateFocusAfterDrop` + microtask `focusSafely`; react-aria: the item's `useSelectableItem` effect). The 50 ms drop timeout runs the update only when no collection change ran it (`DroppingState.handled`); a second run there re-focused the item after focus had moved on (FIX-CDK 2026-11-01, `tests/tree.browser.test.tsx` "does not refocus …").
- A droppable item focuses itself one microtask after it becomes the session target (react-aria: passive effect after the DragManager focused the collection).
- `useDrag` / `useDraggableItem` expose optional internal `_description` metadata for composed renderers. Item metadata pairs instruction text with its original `aria-describedby` accessor. Tree renders these instructions beside the drag button on the server and in the browser only while that accessor is unchanged, with an ID derived from the row ID; standalone hooks retain their browser-created description targets. Custom item hooks may omit the metadata or override their accessor (including explicit `undefined`) and keep ownership of their descriptions.

## Gotchas / deviations
- `DropZone` keeps its own drop half (`../drop-zone/dnd.ts`, earlier port); not merged into `use-drop.tsx` yet.
- Browser-created drag / drop descriptions (`descriptionId`) share a hidden node per distinct text, without reference counting. Tree's drag instructions are owned by their row gridcells instead, so SSR includes both the IDREF and its target; disabled rows have no instruction link. Drop-session descriptions remain browser-created.
- `useAutoScroll` (WebKit macOS only) resets both deltas on every edge `move`: upstream kept the other axis' previous delta (left edge, then bottom edge at mid width kept scrolling horizontally); FIX-CDK 2026-11-01, `tests/dnd-auto-scroll.test.ts`.
- Drag preview renders into a body-level container: it inherits the body's text styles (react-aria: where `<DragPreview>` sits).
- Virtualized collections: no `persistedKeys` for the drop target / dragged keys, and the virtualizer renderer ignores `renderRow` (no drop indicators in a virtualized Tree).
- Chromium: a constructed `DataTransfer` ignores `effectAllowed` / `dropEffect` writes outside a real drag — tests shadow them (`writableEffects`), real drags are unaffected.
- Dev a11y `click-events` warns on drop indicator buttons (`role="button"`, `tabIndex=-1`, `onClick`, no key handler: the DragManager's document key handlers operate them; same markup as RAC).
- Cold keyboard drag from a native drag button (FLAKES 2026-10-29): Enter's native click ends the press at keydown (`../interactions/press.tsx`), so the session starts before the key is released and `setup` runs one frame later. The DragSession ignores an Enter keyup it saw no keydown for (`enterDown`; it dropped at once), starts keyboard when the press was a keyboard one (`DragTarget.keyboard`; the interaction modality reads "virtual" after that click until the keyup), and `registerDropTarget` moves a keyboard session that found no target to the first one that registers (the collection's unit adopts after the button's).
