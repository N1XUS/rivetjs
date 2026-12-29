# libs/cdk/audio-player

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/audio-player`: headless playback around one `<audio>`. Spec: `docs/design/specs/2026-12-23-voice-components-design.md`. Used by `@rivetjs/ui` `AudioPlayer`, `Waveform` (scrubber), `Transcript`.

## Files

| File                                | What                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `index.tsx`                         | exports only. The rest is `.ts`: event-time code that reads browser globals, which the compiler rejects in a component module (RV2001) |
| `player.ts`                         | `createAudioPlayer(options)`: puts the pieces below together. Start here                                                               |
| `types.ts`, `context.ts`            | what an app passes and gets; `AudioPlayerContext`                                                                                      |
| `playback.ts`                       | what one player knows: status, failure, one player at a time                                                                           |
| `start.ts`                          | play from a press, retry                                                                                                               |
| `connect.ts`, `audio-events.ts`     | takes an `<audio>` in and lets it go; what each of its events means                                                                    |
| `buffering.ts`, `position.ts`       | the waiting mark; the position per frame and `--audio-progress`                                                                        |
| `media-controls.ts`                 | Media Session: lock screen and media keys                                                                                              |
| `scrub.ts`, `scrub-time.ts`         | `createScrubber` (pointer and keyboard on a track); point or key → time, `ARROW_SECONDS`                                               |
| `transcript.ts`, `word-keys.ts`     | `createTranscript`: one tab stop, a press seeks; the arrow keys                                                                        |
| `follow-words.ts`, `active-word.ts` | `followWords`: marks and scrolling of its own box; `activeWordAt`, a binary search                                                     |

Tests: `libs/cdk/tests/audio-player.test.ts` on `libs/cdk/tests/fake-audio.ts` (media element with a clock the test turns; ui tests reuse it).

## DOM contract

- Root: `data-audio-player`, `data-status`, `data-playing`, `data-buffering`, `data-muted`, `data-disabled` (the caller writes them).
- Every `[data-audio-progress]` inside the root gets `--audio-progress` (0–1), written only when the third decimal changes.
- Track: `--scrub-hover`, `data-hovering`, `data-dragging`. Words: `[data-word][data-start]` → `data-spoken`, `data-active`.

## Rules / invariants

- Position never goes through a signal per frame: `watch(fn)` / the CSS variable. `seconds()` changes once a second.
- Status follows the element's events, so native controls and media keys work too. `play()` refused by the browser (`NotAllowedError`) is not an error.
- `retry()` loads and plays inside the press (user activation); the error view stays until `playing`.
- Recordings can report `Infinity` as length: the `duration` option covers them.
- A frame is requested only while playing. Leaving the page pauses the sound and gives Media Session back.
- Arrow keys move 5 s, 1 s when the recording is under 30 s. Page keys 10 %. Right-to-left swaps Left / Right.
- A button, link or field inside the track or inside a word keeps its press and its keys (`scrub.ts`, `transcript.ts`, `word-keys.ts`).
- A press on the track focuses its slider for the arrow keys, without a ring (`focusVisible: false`: Safari draws one after a touch).
- `followWords` reads its words again when words come, go or get another `data-start`.
- Only the focused word carries `role="button"`: hundreds of buttons would break reading by line.
