# libs/ui/src/components/relative-time

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/relative-time`: "3 minutes ago" that stays true while the page is open. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

| Part | Element                                                                              |
| ---- | ------------------------------------------------------------------------------------ |
| root | `time[data-slot=relative-time]` with `datetime`, inside a ui `Tooltip` with the date |

## Invariants

- The choice of the unit, the words and the one timer of the page are `@rivetjs/cdk/relative-time`. The server writes the text for its own `now`, the browser takes over once the element is on the screen.
- Without `now` the server cannot say how long ago something was, so it writes the date itself.
- The element is a tab stop only while it has the tooltip, so that a keyboard reaches the exact date.

## Tests

- `libs/ui/tests/relative-time{,.server}.test.tsx`; pages: ui-docs `relative-time-*`.
