# libs/ui/src/components/scene-button

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/scene-button`: one press for several devices, and a line that says how far it is. Rivet-authored. Scenes: `createScenes` of `@rivetjs/cdk/device`.

## Files

| File         | What                                                         |
| ------------ | ------------------------------------------------------------ |
| `root.tsx`   | the button, and Group around several                         |
| `parts.tsx`  | what stands on the button: Icon, Label, Dots                 |
| `status.tsx` | Status, the line below the scenes, its words and RetryButton |
| `context.ts` | what the button shares, `useSceneButton`                     |
| `slots.ts`   | classes of all parts                                         |
| `index.ts`   | exports only                                                 |

## Markup

| Part        | Element                                                                                             |
| ----------- | --------------------------------------------------------------------------------------------------- |
| root        | cdk `Button[aria-pressed]`, `data-slot=scene-button`                                                |
| Icon        | `span[aria-hidden][data-slot=scene-button-icon]`, only when there is an icon                        |
| Label       | `span[data-slot=scene-button-label]`                                                                |
| Dots        | `span[aria-hidden][data-slot=scene-button-dots]` > `i[data-state]`, one for each device             |
| Group       | `div[role=group][data-slot=scene-button-group]`                                                     |
| Status      | `div[data-slot=scene-button-status][data-unanswered]`: `TextSwap[aria-hidden]`, `span[role=status]` |
| RetryButton | cdk `Button[data-slot=scene-button-retry]`, only while a device is missing                          |

## Invariants

- A press on a scene that is on its way does not start it again; `onPress` of the app is called all the same.
- Dots are made by place: a device that answers changes `data-state`, no dot is made again.
- Screen readers hear the beginning, the end and a failure (`span[role=status]`), not every device. The line that counts is hidden from them.
- `icon` is read once in Icon: every read of a JSX value makes it anew.

## Tests

- `libs/ui/tests/home-set{,.server}.test.tsx`; pages: ui-docs `scene-button-*`.
