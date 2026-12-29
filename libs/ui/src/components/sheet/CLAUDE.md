# libs/ui/src/components/sheet

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/sheet`: a panel at one edge that a finger moves to snap points or out of the window. Ours, not from HeroUI. How it moves is `@rivetjs/cdk/sheet-motion`; this folder has the parts and connects them.

## Files

| File             | What                                                                                  |
| ---------------- | ------------------------------------------------------------------------------------- |
| `root.tsx`       | `Sheet`: open or closed, options; NestedRoot, Trigger                                 |
| `layers.tsx`     | Backdrop and Content                                                                  |
| `modeless.tsx`   | Content of a sheet with `isModal={false}`: own portal, Escape, way in and out         |
| `dialog.tsx`     | Dialog: first place, and the effects that attach drag, snap point, open state         |
| `parts.tsx`      | what stands in the dialog: Header, Heading, Body, Footer, Handle, Close, CloseTrigger |
| `sheet-state.ts` | options, the state made of them, what changes the snap point                          |
| `drag.ts`        | connects the dialog with `sheetMotion`, first focus                                   |
| `open-state.ts`  | page behind and sheet around: marks while open, `onAnimationEnd`, the way out         |
| `children-of.ts` | content of a layer: elements, or a function of its state                              |
| `context.ts`     | what the root shares, classes per look                                                |
| `props.ts`       | props of all parts                                                                    |
| `index.ts`       | exports only                                                                          |

`stateClass` comes from `libs/ui/src/utils/state-class.tsx`.

## Markup

| Part                 | Element                                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| root                 | cdk `DialogTrigger`, no element                                                                                                               |
| Backdrop             | cdk `ModalOverlay`, `data-slot=sheet-backdrop`, `data-sheet-snap-points`, first `--sheet-backdrop-opacity`                                    |
| Content              | cdk `Modal`, `data-slot=sheet-content`, `data-placement`, `data-sheet-detached`                                                               |
| Content, modeless    | `span[data-rv-overlay-anchor]`, in the portal `div[data-slot=sheet-content][data-sheet-modal=false]`, `data-entering`, `data-exiting`         |
| Dialog               | cdk `Dialog`, `data-slot=sheet-dialog`, `data-sheet-drawer`, `data-sheet-id`, `data-sheet-snap-points`; first `transform` as a CSS expression |
| Handle               | `div[aria-hidden][data-slot=sheet-handle]` > `div[data-slot=sheet-handle-bar]`                                                                |
| Trigger, Close       | cdk `Button`; Close has `slot=close`                                                                                                          |
| Header, Body, Footer | `div`, `data-slot=sheet-<part>`                                                                                                               |

Written around it: `data-sheet-scaled`, `--sheet-open-progress` on `[data-sheet-wrapper]` (`shouldScaleBackground`); `data-sheet-nested-open`, `--sheet-nested-progress` on the dialog of the sheet around it; `data-sheet-dragging` on both and the backdrop while it is dragged.

## Invariants

- Options are read once, at the root. Only the snap point changes later: the app (`activeSnapPoint`), a release, the handle.
- Three effects of the dialog: drag, snap point, open state. They share the controller through `DragHolder`; it is there only in the browser.
- A closed sheet goes back to its first snap point, unless the app controls it.
- `letBackdropLeave` runs before the animations of the way out are collected. Without it a sheet closed while it still settles is gone at once.
- `onAnimationEnd` is not called for a way in or out that was given up.
- The sheet around a nested one is found by comparing ids, never by a selector made of the id.
- A function child of a layer is called once.
- What goes to a cdk part as `class` is a constant from `stateClass`. Only the close button joins its class itself, with a `slots()` of `parts.tsx` next to `@rivet-class-resolvers slotsOf`: else the build ships tailwind-merge (`tv-merge-census.test.ts`).

## Tests

- `libs/ui/tests/sheet{,-parts,.server}.test.tsx`; Chromium `libs/ui/tests-components/sheet.test.ts`, gestures `libs/cdk/tests/sheet-motion.browser.test.tsx`; pages: ui-docs `sheet-*`.
