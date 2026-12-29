# libs/ui/src/components/speech-input

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/speech-input`: talk instead of typing: one button that becomes a recorder with a level, a clock, Cancel and Done. Steps, microphone, silence, limits, retry, hold and focus = `@rivetjs/cdk/speech-input`. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File                        | What                                                                       |
| --------------------------- | -------------------------------------------------------------------------- |
| `root.tsx`                  | `SpeechInput`: props, state, the page-wide shortcut. Start here            |
| `bar.tsx`                   | Bar: the row with all parts                                                |
| `buttons.tsx`               | Trigger, CancelButton, ConfirmButton, RetryButton                          |
| `texts.tsx`, `step-text.ts` | Label, Timer; the sentence of each step                                    |
| `waveform.tsx`              | Waveform: bars that follow the voice                                       |
| `shortcut.ts`               | `mod+shift+d` for `aria-keyshortcuts`                                      |
| `context.ts`                | what the root shares; `useSpeechInput`, `slotContent`, classes per variant |
| `types.ts`, `labels.ts`     | shared types; words                                                        |

## Markup

```
[speech-input] role=group      data-status, data-active, data-mode, data-disabled, aria-keyshortcuts
  Bar                         data-layout=free for one plain row
    Trigger                   data-speech-trigger; pictures: mic, off, wait
    CancelButton
    Label                     data-hint before the first dictation
    Waveform                  joins with the first dictation
    Timer                     role=timer, data-stopping in the countdown
    RetryButton
    ConfirmButton             data-speech-confirm; busy until the text is there
  span[role=status]           says each step once, visually hidden
```

## Invariants

- Every part is in the server markup. One that is not needed is `data-hidden`, which takes it out of the tab order and the accessibility tree through `visibility`, so parts trade places with a transition. Only the waveform joins later: before that it has nothing to draw.
- One polite live region; the visible texts are not live.
- `LevelBars` in `waveform.tsx` gets the context as a prop: it is drawn after the first dictation starts.
- The shortcut does not start a page by itself (`standalone: false`).

## Tests

- `libs/ui/tests/speech-input.test.tsx`, `speech-input.server.test.tsx`, `voice-refs.test.tsx`; production pages: ui-docs examples `speech-input-*`.
