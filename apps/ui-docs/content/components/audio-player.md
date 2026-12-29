---
title: AudioPlayer
description: "An audio player with a waveform, speed, mute and error handling, as a card or a slim pill."
template: reference
status: experimental
related: [components/waveform, components/transcript, components/voice-visualizer, components/chat-message, showcase/voice]
---

Use it for one recording at a time: a voice note, a call, a podcast preview. The server renders the whole player, and nothing runs before the first use when you pass `peaks` and `duration`.

## Usage

```tsx
import { AudioPlayer } from "@rivetjs/ui/audio-player";
```

::example{id=audio-player-basic}

## Anatomy

`src` is enough: without children the player shows its controls and the error message.

```tsx
import { AudioPlayer } from "@rivetjs/ui/audio-player";

export default () => (
  <AudioPlayer src="/standup.mp3" duration={138} mediaMetadata={{ title: "Weekly standup" }}>
    <AudioPlayer.Meta>
      <AudioPlayer.Title>Weekly standup</AudioPlayer.Title>
      <AudioPlayer.Description>Recorded today, 2 people</AudioPlayer.Description>
      <AudioPlayer.Actions />
    </AudioPlayer.Meta>
    <AudioPlayer.Controls>
      <AudioPlayer.PlayButton />
      <AudioPlayer.Waveform />
      <AudioPlayer.Time />
      <AudioPlayer.SpeedButton />
      <AudioPlayer.VolumeButton />
    </AudioPlayer.Controls>
    <AudioPlayer.Error />
  </AudioPlayer>
);
```

`AudioPlayer.Controls` without children shows what the variant needs. Keep `AudioPlayer.Error` when you write the parts yourself: it holds the retry button. Buttons of your own stand in an `AudioPlayer.Extra` among the controls.

A function as the child of `PlayButton`, `SpeedButton`, `VolumeButton`, `Time` or `Error` gets the player and `defaultChildren()`, what we draw.

## Examples

### Disabled

::example{id=audio-player-disabled}

### Colours, bars and time

::example{id=audio-player-looks}

### Controlled

::example{id=audio-player-controlled}

### Custom layout

::example{id=audio-player-skip}

`useAudioPlayer()` reads and moves the player from anywhere inside.

### Custom icons and time

::example{id=audio-player-custom-icons}

### Custom error

::example{id=audio-player-custom-error}

### Languages

::example{id=audio-player-languages}

### Podcast card

::example{id=audio-player-podcast}

`mediaMetadata` puts the title on the lock screen and connects the media keys while this player is the one that plays.

### Voice messages

::example{id=audio-player-voice-messages}

`variant="compact"` is a 48 px pill. A player that starts pauses the others; set `isExclusive={false}` for sounds that may overlap. Under 360 px the time moves below the bars. On a coloured bubble use `color="current"`: the player drops its surface and takes the text colour. For the spoken words under a player see [ChatMessage](/components/chat-message/#voice-messages); to record one see [SpeechInput](/components/speech-input/#send-the-recording).

### Error and retry

::example{id=audio-player-error}

The message takes the place of the controls. If the focus was in the player it moves to the retry button, and back to play once the file runs. A retry goes on from the same place.

### With a transcript

::example{id=transcript-basic}

A [Transcript](/components/transcript/) inside the player follows it without any wiring.

## Customization

### Tailwind CSS

::example{id=audio-player-custom-styles}

### Global CSS

```css
@layer components {
  .audio-player {
    --audio-player-radius: 12px;
    --audio-player-play-size: 40px;
  }

  .audio-player__time {
    @apply font-mono;
  }
}
```

The variables are set on the root, so give them to `.audio-player` itself, not to a parent.

## Decisions

- A player that starts pauses the others on the page, unless it has `isExclusive={false}`.
- `Extra` stands at the end by default: before the speed in a card, after the time in a pill. `placement="start"` puts it before the time or before the bars. Under 320 px it gets a row of its own in a card.
- When the file fails, the focus goes to `RetryButton`, without one to the first link or button in the error, else to the message.
- `onTimeChange` runs once a second, also while somebody drags. It costs nothing when it is not there.
- `crossOrigin` is needed only to read the sound of a file from another origin, for a visualizer that follows it.
- Its buttons are [Button](/components/button/) and take its props, `radius` for the corners too.
- Parts throw outside an `AudioPlayer`.

## Peaks and length

For a recording in your project the build reads both, see [Audio](https://rivetjs.severyn.pro/guides/assets/audio/):

```tsx
import peaks, { duration } from "./note.mp3?peaks";
```

For an upload, compute both once and store them with the file:

```tsx
import { getAudioShape } from "@rivetjs/cdk/voice";

// { peaks, duration }
export const shapeOf = (file: File) => getAudioShape(file, 96);
```

::example{id=audio-player-from-file}

This one has neither. It reads them from the file.

- `waveformSpacing="tight"` draws thin bars close together, 96 of them.
- Without `peaks` the player reads the bars from the file when it scrolls into view: a flat line first, then the bars grow. That loads the whole file. Over 20 MB, with a data saver or without CORS headers every bar has the same height; the player does not invent a waveform.
- `preload="none"` waits with that until the first play.
- Without `duration` the length has to come from the file as well.

## Keyboard

The waveform is one slider.

| Key                             | Action                                             |
| ------------------------------- | -------------------------------------------------- |
| `Left` / `Right`, `Down` / `Up` | 5 seconds; 1 second in recordings under 30 seconds |
| `Page Up` / `Page Down`         | 10 % of the length                                 |
| `Shift` + arrow                 | The same as a page key, the way of the arrow       |
| `Home` / `End`                  | Start / end                                        |
| `Space` or `K`                  | Play or pause                                      |
| `M`                             | Mute or unmute                                     |

## Styling Reference

### CSS Classes

- `.audio-player`, `.audio-player--card`, `.audio-player--compact`
- `.audio-player__meta`, `__title`, `__description`, `__actions`
- `.audio-player__controls`, `__play-button`, `__waveform`, `__time`, `__extra`, `__speed-button`, `__volume-button`
- `.audio-player__error`, `__error-icon`, `__error-text`, `__error-title`, `__error-description`, `__retry-button`

### Data Attributes

On the root:

- `[data-status]`: `idle`, `playing`, `paused`, `ended`, `error`
- `[data-playing="true"]`, `[data-buffering="true"]`, `[data-muted="true"]`, `[data-disabled="true"]`
- `[data-short="true"]` under 10 seconds; the speed button is hidden then
- `[data-variant]`: `card`, `compact`
- `[data-color]`: `accent`, `default`, `current`
- `[data-placement]` on `Extra`: `start`, `end`

### CSS Variables

| Variable                   | Default                       | Description        |
| -------------------------- | ----------------------------- | ------------------ |
| `--audio-player-inset`     | `16px`, compact `8px`         | Space to the edge  |
| `--audio-player-play-size` | `48px`, compact `32px`        | Size of the button |
| `--audio-player-radius`    | theme, compact button + inset | Corner radius      |

The player writes `--audio-progress` (0–1) on its waveform.

## API Reference

See the [full module API](/api/rivetjs/ui/audio-player/) for every named export and part prop type.

### AudioPlayer

::api{symbol="@rivetjs/ui/audio-player#AudioPlayerRootProps"}

### AudioPlayer.Waveform

::api{symbol="@rivetjs/ui/audio-player#AudioPlayerWaveformProps"}

### AudioPlayer.Time

::api{symbol="@rivetjs/ui/audio-player#AudioPlayerTimeProps"}

### AudioPlayer.SpeedButton

::api{symbol="@rivetjs/ui/audio-player#AudioPlayerSpeedButtonProps"}

### AudioPlayer.Extra

::api{symbol="@rivetjs/ui/audio-player#AudioPlayerExtraProps"}

It also takes `div` attributes.

### AudioPlayer.Error

::api{symbol="@rivetjs/ui/audio-player#AudioPlayerErrorProps"}

### useAudioPlayer

For a component of yours inside. The function children get the same, with `defaultChildren()`; the one of `Time` also `text()`, the time in its `format`.

| State or action                                            | Type          | Description                                                    |
| ---------------------------------------------------------- | ------------- | -------------------------------------------------------------- |
| `status()`                                                 | `AudioStatus` | `"idle"`, `"playing"`, `"paused"`, `"ended"` or `"error"`      |
| `seconds()`, `duration()`                                  | `number`      | The time in whole seconds, and the length                      |
| `isBuffering()`, `isMuted()`, `isDisabled()`               | `boolean`     | What it does now                                               |
| `playbackRate()`, `failures()`                             | `number`      | The speed, and how often loading failed                        |
| `position()`                                               | `number`      | The exact time at this moment. Nothing updates with it         |
| `watch(fn)`                                                | `() => void`  | Calls `fn` with the time on every frame. Returns the end of it |
| `play()`, `pause()`, `toggle()`, `retry()`                 |               | What our buttons do                                            |
| `seek(time)`, `setMuted(isMuted)`, `setPlaybackRate(rate)` |               | Go to a time in seconds, sound, speed                          |

### AudioPlayerLabels

The words of the player, for `labels`. Give only the ones you change.

::api{symbol="@rivetjs/ui/audio-player#AudioPlayerLabels"}

`PlayButton`, `SpeedButton`, `VolumeButton` and `RetryButton` also take [Button](/components/button/) props. `Meta`, `Title`, `Description`, `Actions` and `Controls` take the attributes of their element.

For your own markup use `createAudioPlayer` from [`@rivetjs/cdk/audio-player`](site:cdk/foundations/audio-player/).

## Accessibility

- The player is a named group. Name it with `mediaMetadata.title` or `aria-label`, so several players on a page differ.
- The slider reads "0:42 of 2:18". Buttons say what a press does: play or pause, mute or unmute.
- `labels` puts these words into your language. An `aria-label` on a part wins over them.
- The error is an alert. A second failure has another text, so it is announced again.
- Give speech a transcript (WCAG 1.2.1).

## Related Components

- [Waveform](/components/waveform/): The bars alone, or a live voice.
- [Transcript](/components/transcript/): The spoken words, in step with the player.
- [ChatMessage](/components/chat-message/#voice-messages): Voice messages in a conversation.
- [SpeechInput](/components/speech-input/#send-the-recording): Records one.
