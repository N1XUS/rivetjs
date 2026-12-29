# libs/ui/src/components/tv-remote

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/tv-remote`: a remote for a television, with a picture of the screen if there is one. Behaviour = `@rivetjs/cdk/tv-remote`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File                                                       | What                                                                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `root.tsx`, `root-props.ts`                                | `TvRemote`: puts everything together. Start here                                                                               |
| `power.ts`                                                 | on, off, asked, no answer                                                                                                      |
| `actions.ts`, `screens.ts`                                 | what pad and keys do; the pictures of the screen that follow                                                                   |
| `volume.ts`                                                | the volume in numbers and words, how long it is on the screen                                                                  |
| `attached.ts`                                              | a cdk behaviour on an element that an app may draw again                                                                       |
| `context.ts`, `labels.ts`, `slots.ts`                      | what the root shares, `useTvRemote`; our English words; classes                                                                |
| `screen.tsx`                                               | Screen, `useTvRemoteScreen`                                                                                                    |
| `controls.tsx`, `volume-bar.tsx`, `keys.tsx`, `status.tsx` | Controls, Pad, Knob, Arrow; Volume; Keys, Key and the ready keys; Status                                                       |
| `shelves/`                                                 | Shelves (`shelves.tsx`), Rows, Shelf, Item (`shelf.tsx`), Opened (`opened.tsx`); focus and open picture (`focus.ts`); contexts |

## Invariants

- Children of the root = the layout. A picture goes into `Screen`.
- It says what was asked by callbacks and shows what the television said by props. Off: only the power key does something.
- The screen that came last listens, first it and then the app.
- OK on an open picture = play and pause.
- The focus stays on its picture when other rows come (`focus.ts` keeps the id), else it goes to the nearest place.
- Rows of a page from a server wake with the script that moves them (`isAwake`). Until then the stylesheet puts the focused picture in the middle.

## Tests

- `libs/ui/tests/devices-set*.test.tsx`; cdk `libs/cdk/tests/tv-remote.browser.test.tsx`; ui-docs examples `tv-remote-*`.
