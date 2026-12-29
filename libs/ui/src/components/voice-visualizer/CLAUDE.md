# libs/ui/src/components/voice-visualizer

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/voice-visualizer`: a few bars that show what a voice app does now. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

| Part | Element                                                                                                                       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- |
| root | `span[data-slot=voice-visualizer]`, `data-state`, `data-disabled`; at its end `span[role=status]` with the words of the state |
| Bars | `span[aria-hidden][data-slot=voice-visualizer-bars]`, one `span` per bar with `--bar` and `--bar-light`                       |

## Invariants

- The server renders the bars of the state at rest. `drawVoiceBars` of `@rivetjs/cdk/voice` moves them while they are on the screen.
- An idle visualizer needs no script: a change of `state` starts it.
- The state is said once, politely, as text for screen readers. The bars are decoration.
- A `stream` is read and never stopped.

## Tests

- `libs/ui/tests/{waveform,waveform.server,voice-refs}.test.tsx`; pages: ui-docs `voice-visualizer-*`.
