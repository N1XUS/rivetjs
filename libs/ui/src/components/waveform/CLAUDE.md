# libs/ui/src/components/waveform

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/waveform`: sound as bars, a recording that can be moved in or a voice now. Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File                  | What                                                                             |
| --------------------- | -------------------------------------------------------------------------------- |
| `waveform.tsx`        | `Waveform`: chooses one of the two; Bars. Start here                             |
| `root-static.tsx`     | a recording: position, shape from `peaks` or from the file                       |
| `waveform-static.tsx` | its bars, the playhead, and the track with the slider (also used by AudioPlayer) |
| `position.ts`         | current time, held here or by the app, and the scrubber                          |
| `root-live.tsx`       | a voice now: named picture                                                       |
| `waveform-live.tsx`   | its bars (also used by MicSelector and SpeechInput)                              |
| `waveform-context.ts` | what the bars share, how many there are                                          |
| `props.ts`            | types of the props                                                               |

`audio-player`, `mic-selector` and `speech-input` import from `waveform-static.tsx`, `waveform-live.tsx`, `waveform-context.ts`.

## Markup

```
[waveform] data-variant=static           --waveform-bars, --waveform-progress; pointer moves the position
  [waveform-bars]                        data-density, data-reading while the file is read
  Playhead                               only when the app writes it
  input[type=range]                      name, value and keys for assistive technology
  [waveform-tip]                         time under the pointer

[waveform] data-variant=live role=img    aria-label = state in words
  [waveform-bars]                        data-layout=history|tone
```

## Invariants

- The server renders all bars of a recording from `peaks`. No script before the first use; only `src` without `peaks` reads the file, when the waveform is seen.
- The number of bars is fixed on the server. Bars that do not fit are hidden by CSS: evenly for a recording, the oldest first for a voice.
- Without `progress` the track takes `--audio-progress`, which a player writes every frame.

## Tests

- `libs/ui/tests/waveform{,.server}.test.tsx`, `waveform-pictures.test.tsx`, `voice-refs.test.tsx`; pages: ui-docs examples `waveform-*`.
