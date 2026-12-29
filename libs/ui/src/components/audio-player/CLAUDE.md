# libs/ui/src/components/audio-player

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/audio-player`: plays one recording. Playback, scrubbing, errors and media keys = `@rivetjs/cdk/audio-player` (its CLAUDE.md shows the attributes that it reads). Spec `docs/design/specs/2026-12-23-voice-components-design.md`.

## Files

| File                    | What                                                                |
| ----------------------- | ------------------------------------------------------------------- |
| `root.tsx`              | `AudioPlayer`: props, the player, the `<audio>`. Start here         |
| `player-options.ts`     | props of the root → options of the cdk player                       |
| `look.tsx`              | what the parts need beside the player: variant, colour, bars, words |
| `layout.tsx`            | Meta, Title, Description, Actions, Controls, Extra                  |
| `buttons.tsx`           | PlayButton, SpeedButton, VolumeButton                               |
| `waveform.tsx`          | Waveform: the bars that are the slider                              |
| `time.tsx`              | Time: position and length as text                                   |
| `error.tsx`             | Error, RetryButton                                                  |
| `error-focus.tsx`       | the focus goes to "Retry" and back to "Play"                        |
| `time-change.tsx`       | `onTimeChange`: each whole second                                   |
| `context.ts`            | the look for the parts; `useAudioPlayer`                            |
| `types.ts`, `labels.ts` | shared types; words                                                 |

## Markup

```
[audio-player] role=group      data-audio-player, data-status, data-playing, data-buffering, data-muted, data-short, data-variant
  audio
  Meta                        Title, Description, Actions; only when the app writes it
  Controls
    PlayButton                data-audio-play; pictures: play, pause, wait (data-shown)
    Waveform                  data-audio-progress > slider and bars
    Time
    SpeedButton, VolumeButton not in "compact"
    Extra                     buttons of the app
  Error                       role=alert, data-audio-error; RetryButton is data-audio-retry
```

## Invariants

- The server renders the whole player: bars from `peaks`, length from `duration`. Nothing runs before the first use. Only a player without `peaks` or `duration` starts when it scrolls into view, because they have to come from the file.
- The position moves every frame as `--audio-progress` on the waveform; the time text changes once a second.
- Parts inside (`Transcript`, your own) reach the player through `useAudioPlayer`, which reads `AudioPlayerContext` of the cdk.
- Focus after a failure goes to `data-audio-retry` and back to `data-audio-play`; without them to the first control of the error, then to the error itself.
- `audioRef` is bound after the attributes of `<audio>`: one that sets its own source must not lose it to an absent `src`.

## Tests

- `libs/ui/tests/audio-player.test.tsx`, `audio-player.server.test.tsx`, `voice-refs.test.tsx`; production pages: ui-docs examples `audio-player-*`.
