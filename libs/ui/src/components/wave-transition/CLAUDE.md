# libs/ui/src/components/wave-transition

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/wave-transition`: two views in one box, swapped by a wave that starts where somebody presses. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`. This folder is markup, state and the press; motion, filter and light are `wave.ts` of `@rivetjs/cdk/effects`.

## Markup

| Part     | Element                                                                                                                                      |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| root     | `div[data-wave-transition]`, `data-active`, `data-disabled`; at its end `div[data-wave-light]`, and the cover button for `trigger="content"` |
| Content  | `div[data-wave-content]`                                                                                                                     |
| From, To | `div[data-wave-view]`, `data-slot=wave-transition-from` or `-to`, the hidden one `inert`                                                     |
| Trigger  | ui `Button[data-slot=wave-transition-trigger]`                                                                                               |

## Invariants

- The server renders both views and marks the hidden one `inert`. After that the motion owns `inert`, so `From` and `To` read the state once: a changed state first pulls the old view, then brings the new one.
- The press: down is pull, up on the button is go, leaving the button is back, and coming back pulls again. A key or a screen reader has no "down", so it gets the short version.
- `onChange` runs when the views change, not at the press.
- An `isActive` that changes from outside runs the wave too. When the app refuses `onChange` and its state stays, the wave springs back. When the state follows later, the wave starts from the button that asked.

## Tests

- `libs/ui/tests/wave-transition{,.server}.test.tsx`; pages: ui-docs `wave-transition-*`.
