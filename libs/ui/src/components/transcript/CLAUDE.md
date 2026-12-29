# libs/ui/src/components/transcript

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/transcript`: what was said, word by word. The words light up with the playback, a press on one plays from there. Rivet-authored. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Markup

| Part | Element                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------ |
| root | `div[role=group][data-slot=transcript]`, one tab stop, `data-interactive` when words seek, `data-started` past the start |
| Turn | `div[data-slot=transcript-turn]`: `div[data-slot=transcript-speaker]`, `p[data-slot=transcript-text]`                    |
| Word | `span[data-word][data-slot=transcript-word]`, `data-start`, `data-spoken`, `data-active`                                 |

## Invariants

- Words are plain text for reading and for search engines, and the server renders all of them.
- Timing, scrolling and keys are `createTranscript` of `@rivetjs/cdk/audio-player`. Marks move as attributes on the words that change, not as signals: a row writes its marks once, from then on they belong to the cdk.
- Turns go by the index of their first word and words by theirs, so words that are added while somebody speaks leave the others alone: focus, selection and marks stay.
- Inside an `AudioPlayer` it follows and seeks that player. Anywhere else the app passes `currentTime` and `onSeek`.

## Tests

- `libs/ui/tests/transcript{,.server}.test.tsx`; pages: ui-docs `transcript-*`.
