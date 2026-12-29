# libs/ui/src/components/toast

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/toast`: short messages in a stack at the edge of the screen, and `toast()` to show them from anywhere. Ported from HeroUI v3.2.6 `packages/react/src/components/toast` onto `@rivetjs/cdk/toast` + `@rivetjs/cdk/state/toast`.

## Files

| File                                | What                                                                               |
| ----------------------------------- | ---------------------------------------------------------------------------------- |
| `toast-function.ts`                 | `toast()` with its helpers, the default queue `toastQueue`                         |
| `toast-queue.ts`                    | `ToastQueue`, what an app makes                                                    |
| `exit-aware-queue.ts`               | the queue behind it: exits, updates in place, reasons to pause; `exitAwareQueueOf` |
| `steady-timer.ts`                   | the countdown of a toast with a new timeout, on a clock that nobody can set        |
| `types.ts`, `constants.ts`          | content and options of a toast; sizes and times                                    |
| `provider.tsx`, `provider-props.ts` | `Toast.Provider`: its props, their defaults, which layout a toast gets             |
| `region.tsx`                        | the element around the toasts, its context                                         |
| `region-state.ts`                   | closing toasts, narrow window, pauses, heights, end of an exit                     |
| `stack-use.ts`, `hotkey.ts`         | pointer / focus / Escape → is the stack in use; Alt+T                              |
| `toast.tsx`                         | `Toast`, the element of one message                                                |
| `stack-place.ts`                    | place of a toast in the stack → CSS variables                                      |
| `measured-height.ts`                | height of a toast, measured again when content or width change                     |
| `reach.ts`, `leave-focus.ts`        | tab order, `aria-hidden`, `inert`; where the focus goes when its toast leaves      |
| `default-toast.tsx`                 | our arrangement of the parts                                                       |
| `parts.tsx`, `indicator.tsx`        | Content, Title, Description, CloseButton, ActionButton; Indicator                  |
| `context.ts`, `set-ref.ts`          | what region and parts share, classes per placement; `ref` of the app               |
| `index.ts`                          | exports only                                                                       |

## Markup

| Element                           | Attributes                                                                                                                                                                                                       |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| region `div`                      | `data-slot=toast-region`, `data-expanded`; `--gap`, `--placement`, `--scale-factor`, `--toast-width`                                                                                                             |
| toast `div`, each in its own `li` | `data-slot=toast`, `data-entering`, `-exiting`, `-expanded`, `-frontmost`, `-hidden`, `-index`, `-placement`; `--offset-collapsed`, `--offset-expanded`, `--scale-collapsed`, `--front-height`, `--toast-height` |
| parts                             | `data-slot=toast-content`, `toast-title`, `toast-description`, `toast-indicator` (`data-swapped`), `toast-default-icon`, `toast-close`, `toast-action-button`                                                    |

## Invariants

- The server renders only the anchor of the cdk region. The region is made with the first toast and goes with the last one; everything about the stack lives and ends with it. A resumed page finds its queue by `name`: several queues on a page need different names, and a queue belongs to module level.
- The region finds its queue by the identity of the `visibleToasts` array (`exitAwareQueueOf`, weak list: `tests/toast-queue-gc.test.ts`).
- Closing calls `onClose` at once. The element then holds its toast (`holdExit`) and removes it when its CSS animations end (`finishExit`): timing is in `toast.css` only, `exitDuration` is the fallback.
- Closing toasts take up no room for the others and keep their own place. They do not count for opening the stack.
- Countdowns wait for a set of reasons (`interaction`, `visibility`, `external`) and go on when the last one is gone. A stack that `isExpanded` keeps open is no reason.
- The default layout reads the queue's signal, so `update()` and `promise()` change it in place. A function child runs once per toast: read `toast.content` in accessors.
- The options of the provider are read once.
- A class of `slotsOf` / `slotsFor` handed to another component needs `// @rivet-class-resolvers <name>` in the same file, and for our own `Button` / `CloseButton` also a local `slots()` around the call, or tailwind-merge is shipped (`libs/ui/tests/tv-merge-census.test.ts`).

## Tests

- `libs/ui/tests/toast{,.server}.test.tsx`, `toast-queue-gc.test.ts`; Chromium `libs/ui/tests-components/toast.test.ts`; pages: ui-docs `toast-*`.
