# libs/ui/src/components/drawer

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/drawer`: a dialog that slides in from one side and can be pushed back out. Ported from HeroUI v3.2.6 `packages/react/src/components/drawer` onto `@rivetjs/cdk/dialog` and `@rivetjs/cdk/modal`. Their `Drawer.Content` is `Drawer.Container` here; `Drawer.Content` is ours: backdrop, container and dialog in one.

## Files

| File         | What                                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| `root.tsx`   | `Drawer`: open or closed, its side; Trigger                                    |
| `layers.tsx` | Backdrop, Container, Dialog, and Content = all three with a close button       |
| `parts.tsx`  | what stands in the dialog: Header, Heading, Body, Footer, Handle, CloseTrigger |
| `drag.ts`    | `drawerDrag`: a finger pushes the drawer out                                   |
| `context.ts` | what root, backdrop and container share, classes per look                      |
| `props.ts`   | props of all parts                                                             |
| `index.ts`   | exports only                                                                   |

`stateClass` comes from `libs/ui/src/utils/state-class.tsx`.

## Markup

| Part           | Element                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------- |
| root           | cdk `DialogTrigger`, no element                                                                   |
| Trigger        | cdk `Button`, `data-slot=drawer-trigger`                                                          |
| Backdrop       | cdk `ModalOverlay`, `data-slot=drawer-backdrop`, in the overlay layer                             |
| Container      | cdk `Modal`, `data-slot=drawer-content`, `data-placement` (own, else root, else `bottom`)         |
| Dialog         | cdk `Dialog`, `data-slot=drawer-dialog`, `data-placement`, `touch-action: none` while dismissable |
| Header, Footer | `div`, `data-slot=drawer-<part>`                                                                  |
| Body           | `div[data-slot=drawer-body]`, `touch-action: pan-y`                                               |
| Handle         | `div[aria-hidden][data-slot=drawer-handle]` > `div[data-slot=drawer-handle-bar]`                  |
| Heading        | cdk `Heading slot=title`, names the dialog                                                        |
| CloseTrigger   | ui `CloseButton slot=close`, `data-slot=drawer-close-trigger`                                     |

## Drag

- From 8 px on, only towards the own side, never from controls or the body, never from a drawer inside this one. Mouse: first button only.
- Closes past 30 % of the drawer or faster than 0.5 px/ms, only on `pointerup`. `pointercancel` and a lost capture bring it back.
- `setPointerCapture` on the dialog takes a finger from the pressed element, whose `lostpointercapture` bubbles to the dialog: only one of the dialog itself ends the drag. A mouse has no such capture, so test with real touches.
- One pointer per drag: other fingers neither move nor release the drawer. Only speed towards the own side closes.
- Caught on its way back, the drawer goes on from where it is (`Press.from`).
- A drawer that is pushed out keeps its `transform`: the CSS way out (`translate`) starts from there.
- The way back runs on `@rivetjs/cdk/motion` with the force of the finger; at rest `transform` and `transition` are taken off. Reduced motion: at once.
- The size is read once, at the release.
- `left` and `right` are sides of the window, also in RTL.
- An effect of the dialog attaches the drag, on a page from the server before any press on it.

## Invariants

- Backdrop and Container both mark the context, so a Backdrop with `isOpen` needs no root.
- Side and `isDismissable` reach the dialog once, when it is made. The class of the container stays live.
- What goes to a cdk part as `class` is a constant from `stateClass`. Only the close button joins its class itself, with a `slots()` of `parts.tsx` next to `@rivet-class-resolvers slotsOf`: else the build ships tailwind-merge (`tv-merge-census.test.ts`).

## Tests

- `libs/ui/tests/drawer{,-parts,.server}.test.tsx`; Chromium `libs/ui/tests-components/drawer.test.ts`; pages: ui-docs `drawer-*`.
