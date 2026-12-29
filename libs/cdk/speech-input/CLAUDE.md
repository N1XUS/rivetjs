# libs/cdk/speech-input

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/speech-input`: dictation steps, from a press to text. Styled layer: `libs/ui/src/components/speech-input`. Docs: `apps/cdk-docs/content/foundations/speech-input.md`. Spec: `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File            | What                                                                                                          |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| `index.tsx`     | exports only. The rest is `.ts`: event-time code that reads `window` and `document` (RV2001 in a `.tsx` file) |
| `types.ts`      | props, status, what is open while a dictation runs                                                            |
| `state.ts`      | `createSpeechState`, status, level, going to the next step                                                    |
| `recording.ts`  | the way from start to text: start, finish, transcribe, cancel, retry. Start here                              |
| `input.ts`      | opens the stream, records it, closes everything                                                               |
| `clock.ts`      | seconds, countdown, silence, the limit                                                                        |
| `hold.ts`       | records while a button is down                                                                                |
| `events.ts`     | press, keys, shortcut → what to do                                                                            |
| `focus-part.ts` | moves the focus between the buttons                                                                           |

## API

- `createSpeechState(props)`: signals `seconds`, `countdown`, `text`; status through `speechStatus(state)` (`status` prop wins).
- Status: `idle → requesting → recording → transcribing → ready`; early ends `denied`, `unavailable` (also: no device, unsupported), `no-speech`, `failed` (transcriber rejected, audio kept).
- Act: `startSpeech`, `finishSpeech`, `cancelSpeech`, `retrySpeech`, `toggleSpeech`, `holdSpeech`, `disposeSpeech`; from events: `speechPressStart`, `speechPress`, `speechKeyDown`, `speechShortcutKeyDown`.
- `isSpeechActive`, `isSpeechStopped`, `speechVoice(state)` (level of the running recording).

## Rules / invariants

- Microphone only from a press. Stream opened here (or by `getStream`) stops when the recording ends, before `onTranscribe`; `stream` of the app never stops.
- `run.turn` changes with every start / stop / cancel; every `await` checks it, so late permissions and late texts are dropped.
- `getStream` → `null`: nothing recorded, empty Blob, level from `voice` (demos, recognisers that listen themselves).
- Silence: level ≤ 0.16 counts as quiet; one reading counts for 250 ms at most (hidden tabs tick once a second). No level available → everything counts as speech, `silenceTimeout` off.
- Under 120 ms of speech → `no-speech`, `onTranscribe` not called.
- Hold: release anywhere, `blur`, `pagehide`, hidden page end it; under 300 ms = tap = nothing recorded. `pointerType: "virtual"` toggles.
- Focus: `[data-speech-confirm]` on start, `[data-speech-trigger]` after; never taken from an element outside the root. Hold moves no focus.
- Escape: discards, `preventDefault` + `stopPropagation` (dialog around stays open); idle lets it through.

## Tests

`libs/cdk/tests/speech-input.test.ts` (fakes: `fake-microphone.ts`). DOM: `libs/ui/tests/speech-input.test.tsx`.
