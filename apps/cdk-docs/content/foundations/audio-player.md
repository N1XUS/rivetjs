---
title: Audio player
description: "Playback state for an audio element: seek, speed, mute, errors, one player at a time and transcript timing."
template: guide
status: experimental
related: [foundations/voice, foundations/relative-time, components/slider]
---

`createAudioPlayer` turns an `<audio>` element into state you can render. The element stays in charge: media keys, native controls and your own code on it all arrive in the same state.

## Import and example

```tsx check
import { createAudioPlayer } from "@rivetjs/cdk/audio-player";
import { formatDuration } from "@rivetjs/cdk/voice";
import { Button } from "@rivetjs/cdk/button";

export function Player(props: { src: string; duration: number }) {
  const player = createAudioPlayer({ duration: () => props.duration });
  return (
    <div data-audio-player="" data-status={player.status()} role="group" aria-label="Voice note">
      <audio ref={player.ref} src={props.src} preload="metadata" />
      <Button onPress={() => player.toggle()}>{player.status() === "playing" ? "Pause" : "Play"}</Button>
      <div data-audio-progress="" class="progress" />
      <span>{formatDuration(player.seconds())}</span>
      {player.status() === "error" ? <Button onPress={() => player.retry()}>Retry</Button> : null}
    </div>
  );
}
```

```css
.progress {
  scale: var(--audio-progress, 0) 1;
  transform-origin: left;
}
```

Put `data-audio-player` on the root. Every `[data-audio-progress]` inside gets `--audio-progress` (0–1) on each frame while the sound plays, so a moving bar costs no re-render.

## createAudioPlayer

### Options

| Option | Default | Behavior |
| --- | --- | --- |
| `duration` | - | Length in seconds before the file loads, and for recordings that do not know their own. |
| `isExclusive` | `true` | Pauses the other players on the page when this one starts. |
| `isDisabled` | `false` | Nothing plays or seeks. |
| `isMuted`, `defaultMuted`, `onMuteChange` | `false` | Muted, controlled or not. |
| `playbackRate`, `defaultPlaybackRate`, `onPlaybackRateChange` | `1` | Speed, controlled or not. The pitch stays. |
| `mediaMetadata` | - | Title, artist and artwork for the lock screen. |
| `onPlayingChange`, `onEnded`, `onError` | - | `onError` gets `{ reason: "network" \| "decode" \| "unsupported", message }`. |

### State and actions

| Member | Behavior |
| --- | --- |
| `ref` | Goes on the `<audio>` element. `audio()` returns it. |
| `status()` | `idle`, `playing`, `paused`, `ended`, `error`. |
| `isBuffering()` | Waits for data. |
| `seconds()` | Current time in whole seconds. Changes once a second. |
| `position()` | Exact time now. Not reactive. |
| `watch(fn)` | Calls `fn(time)` on every frame while playing and on every seek. Returns the remover. |
| `duration()` | Length in seconds, 0 while unknown. |
| `play()`, `pause()`, `toggle()`, `seek(time)` | - |
| `scrub(time)` | Shows a time without moving the sound; `scrub(undefined)` goes back. |
| `setMuted(value)`, `setPlaybackRate(rate)` | - |
| `retry()` | Loads the file again and plays from the same place. |
| `failures()` | Failed loads in a row. |

A browser that refuses to start sound without a press is not an error: the player stays as it was.

`AudioPlayerContext` hands the player to parts further down.

## Scrubber

`createScrubber` turns a track into a seek bar. Spread its handlers on the track and put a native `<input type="range">` inside for the keyboard and assistive technology.

- Pointer: `hovered()` is the time under the pointer, `onScrub` runs while dragging, `onCommit` on release, `onCancel` when a touch turns into scrolling. The track gets `--scrub-hover`, `data-hovering` and `data-dragging`.
- Keyboard: arrows 5 seconds (1 second when the recording is under 30 seconds), Page Up, Page Down or Shift with an arrow 10 %, Home, End, Space or K for `onTogglePlay`, M for `onToggleMute`.
- A button or a link inside the track keeps its press: a marker on it can be pressed.
- `timeForKey(key, time, duration, rtl?)` and `timeAtPoint` are the same maths without the element.

## Transcript timing

Words are elements with `data-word` and `data-start`.

| Export | Signature | Behavior |
| --- | --- | --- |
| `activeWordAt` | `(words: { start }[], time) => number` | Index of the word said at this time, -1 before the first. |
| `followWords` | `(box, { autoScroll? }?) => WordFollower` | Words may come, go and change their time. `show(time)` marks words with `data-spoken` and `data-active` and scrolls the box, not the page. It waits while the reader looks elsewhere; `resume()` ends the wait. |
| `createTranscript` | `({ onSeek?, autoScroll?, describe? }) => TranscriptController` | `followWords` plus one tab stop, arrow keys, Enter and presses. A button, link or field inside a word keeps its press and its keys. |

## Styled components

[AudioPlayer](https://ui.rivetjs.severyn.pro/components/audio-player/), [Waveform](https://ui.rivetjs.severyn.pro/components/waveform/) and [Transcript](https://ui.rivetjs.severyn.pro/components/transcript/) are built on this module.
