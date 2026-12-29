# libs/cdk/voice

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/cdk/voice`: microphone, level and recording helpers. Spec: `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File | What |
| --- | --- |
| `types.ts` | `VoiceFrame` (`level`, five `bands`), `VoiceSource` (pulled once per drawn frame, never a signal), `VoiceInput`. |
| `level.ts` | `followStream`, `followElement`: one shared, reference-counted `AudioContext`. |
| `simulate.ts` | `simulateVoice`: made-up voice for demos and tests, clock driven, opens nothing. |
| `microphone.ts` | `openMicrophone`, `microphoneStatusOf`, `listMicrophones`, `watchMicrophones` (device changes), `microphonePermission` (reads the state, never prompts), `microphoneConstraints`. |
| `recorder.ts` | `recordVoice`: Blob + duration. |
| `shape.ts` | `createAudioShape`: bars + length of a file nobody analyzed, as signals; cache per URL / Blob, two reads at a time, 20 MB limit, respects data saver. Used by ui `Waveform src` and `AudioPlayer` without `peaks`. |
| `peaks.ts` | `getAudioPeaks`, `getAudioShape` (+ length), `peaksOf`, `fitPeaks`, `formatDuration`. |
| `bars.ts` | `drawVoiceBars`, `stopVoiceBars`, `voiceBarAt` (the same bar on the server). Bars grow with `clip-path`, never height or `scaleY` (caps stay round, no layout). |

## Rules / invariants

- The microphone opens only from a press. A stream opened here is stopped here; a stream passed in is never stopped.
- An element gets one `MediaElementSource` for its lifetime (browsers allow only one).
- Nothing at import time or on the server. No request except `getAudioPeaks(url)` / `getAudioShape(url)` / `createAudioShape`. Audio never leaves the page.
