# libs/ui/src/components/modal

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/modal`: a dialog over the page. Ported from HeroUI v3.2.6 `packages/react/src/components/modal` onto `@rivetjs/cdk/dialog` and `@rivetjs/cdk/modal`; `Modal.Content`, `isAnimated` and the text of a header that becomes a heading are ours.

## Files

| File              | What                                                                                         |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `root.tsx`        | `Modal`: open or closed; Trigger                                                             |
| `layers.tsx`      | Backdrop, Container, Dialog, and Content = all three with a close button                     |
| `parts.tsx`       | what stands in the dialog: Header, Icon, Heading, Body, Footer, CloseTrigger                 |
| `context.ts`      | what root and container share, classes per look                                              |
| `props.ts`        | props of all parts                                                                           |
| `index.ts`        | exports only                                                                                 |

## Markup

| Part                       | Element                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------ |
| root                       | cdk `DialogTrigger`, no element                                                      |
| Trigger                    | cdk `Pressable` around `div[role=button][data-slot=modal-trigger]`                   |
| Backdrop                   | cdk `ModalOverlay`, `data-slot=modal-backdrop`, in the overlay layer                 |
| Container                  | cdk `Modal`, `data-slot=modal-container`, `data-placement` (default `auto`)          |
| Dialog                     | cdk `Dialog`, `data-slot=modal-dialog`, `data-placement`, `SurfaceContext` `default` |
| Header, Body, Footer, Icon | `div`, `data-slot=modal-<part>`                                                      |
| Heading                    | cdk `Heading slot=title`, names the dialog                                           |
| CloseTrigger               | ui `CloseButton slot=close`, `data-slot=modal-close-trigger`                         |

## Invariants

- What opens and closes, focus, scroll lock and the hidden page belong to the cdk; the motion is cdk `attachDialogMotion` (`isAnimated={false}`: the CSS fades).
- Backdrop: a click goes to the handler of the app and stops there. `motion` stands after the rest attributes.
- Container and Dialog share `scroll`, `size` and `placement` once, when they are made. The class of the container itself stays live.
- A function child of Container is called once.
- `state` of the root: `isOpen` is an accessor that nobody writes, changes go back through `onOpenChange`.
- Parts outside of a `Modal` have only the classes of the app. A Backdrop with `isOpen` needs no root.
- What goes to a cdk part as `class` is a constant from `stateClass` (`libs/ui/src/utils/state-class.tsx`), not a call in the JSX: a call would be a live prop.
- The close button takes its class from a `slots()` of `parts.tsx`, next to `@rivet-class-resolvers slotsOf`: with `stateClass` the build would ship tailwind-merge (`tv-merge-census.test.ts`).

## Tests

- `libs/ui/tests/modal{,-parts,.server}.test.tsx`; Chromium `libs/ui/tests-components/modal.test.ts`; pages: ui-docs `modal-*`.
