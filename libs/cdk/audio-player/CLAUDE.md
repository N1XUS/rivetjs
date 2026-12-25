# libs/cdk/audio-player

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/audio-player`: headless playback around one `<audio>`. Spec: `docs/design/specs/2026-12-23-voice-components-design.md`. Used by `@rivetjs/ui` `AudioPlayer`, `Waveform` (scrubber), `Transcript`.

## Files

| File | What |
| --- | --- |
| `index.tsx` | Re-exports only. The rest is `.ts`: event-time code that reads browser globals, which the compiler rejects in a component module (RV2001). |
| `player.ts` | `createAudioPlayer(options)`, `AudioPlayerContext`: status, buffering, position, speed, mute, errors + retry, exclusivity, Media Session. |
| `scrub.ts` | `createScrubber` (pointer + keyboard on a track), `timeForKey`, `timeAtPoint`, `ARROW_SECONDS`. |
| `transcript.ts` | `activeWordAt` (binary search), `followWords` (marks + own-box scrolling), `createTranscript` (one tab stop, arrow keys, press seeks). |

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
- Only the focused word carries `role="button"`: hundreds of buttons would break reading by line.
