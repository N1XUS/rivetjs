---
title: SpeechInput
description: "Dictation button that becomes a recorder with a live level, a clock and clear errors."
template: reference
status: experimental
related: [components/audio-player, components/mic-selector, components/waveform, components/prompt-input, components/aurora, showcase/voice]
---

Let people talk instead of typing. One button records, shows that it hears them, and returns text from the transcriber you connect. Nothing is sent anywhere until your `onTranscribe` does it.

## Usage

```tsx
import { SpeechInput } from "@rivetjs/ui/speech-input";
```

::example{id=speech-input-basic}

```tsx
import { SpeechInput } from "@rivetjs/ui/speech-input";

export default () => (
  <SpeechInput
    onTranscribe={async ({ audio, signal }) => {
      const response = await fetch("/api/transcribe", { method: "POST", body: audio, signal });
      if (!response.ok) throw new Error("Transcription failed");
      return response.text();
    }}
    onText={(text) => console.log(text)}
  />
);
```

Reject to show "Could not transcribe" with "Try again"; the audio is kept, so nobody has to repeat themselves. Return an empty string when there was no speech.

## Anatomy

Without children the control renders every part. Each one shows itself in the steps that need it.

```tsx
import { SpeechInput } from "@rivetjs/ui/speech-input";

export default () => (
  <SpeechInput onTranscribe={() => "Hello"}>
    <SpeechInput.Bar>
      <SpeechInput.Trigger />
      <SpeechInput.CancelButton />
      <SpeechInput.Label />
      <SpeechInput.Waveform />
      <SpeechInput.Timer />
      <SpeechInput.RetryButton />
      <SpeechInput.ConfirmButton />
    </SpeechInput.Bar>
  </SpeechInput>
);
```

A function as the child of `Trigger`, `CancelButton`, `ConfirmButton`, `RetryButton`, `Label` or `Timer` gets the dictation and `defaultChildren()`, our icon or text for this step.

## Examples

### Disabled

::example{id=speech-input-disabled}

### Shortcut and events

::example{id=speech-input-events}

### Custom label and icon

::example{id=speech-input-custom-label}

### Custom layout

::example{id=speech-input-custom-layout}

`layout="free"` on `Bar` is a plain row in the order you write: parts that a step does not need take no room. `useSpeechInput()` starts and ends the dictation from a component of yours.

### In a composer

::example{id=speech-input-composer}

`variant="composer"` is a mic button for a toolbar. It takes the free width while it records, and `onText` puts the words into the field.

### Hold to talk

::example{id=speech-input-hold}

Use `mode="hold"` for short messages. Letting go sends, wherever the pointer is by then. A quick tap sends nothing.

### Send the recording

::example{id=speech-input-voice-message}

A voice message needs no transcriber. Keep `audio` and `duration` from `onTranscribe`, compute the waveform with `getAudioPeaks`, and return the sentence to announce ("Voice message sent"). Send in `onText`: it is never called for a discarded recording. This example opens your microphone; the recording stays on the page.

### Stop on silence

::example{id=speech-input-silence}

`silenceTimeout` ends the recording after a pause, with a countdown over the last three seconds. Speaking again cancels the countdown.

### When it does not work

::example{id=speech-input-states}

A refused microphone, silence, a missing device and a transcriber that fails each have their own words and a way on.

### With a microphone picker

::example{id=speech-input-with-mic-selector}

Share one Signal between `deviceId` of [MicSelector](/components/mic-selector/) and `SpeechInput`.

## Customization

### Tailwind CSS

::example{id=speech-input-custom-styles}

### Global CSS

```css
@layer components {
  .speech-input__bar {
    @apply rounded-lg;
  }

  .speech-input__timer {
    @apply font-mono;
  }
}
```

## Decisions

- Nothing is recorded before a press, and `onTranscribe` gets the audio after the microphone is off.
- A recording under 120 ms counts as no speech. In hold mode a press under 300 ms is a tap and records nothing.
- After a failed transcription the audio is kept: "Try again" sends the same recording.
- With `layout="free"` the bar changes its width with the parts. The default layout keeps its four columns, so nothing jumps.
- `preventDefault()` in your `onKeyDown` keeps Escape from throwing the dictation away.
- `controlsRef` hands the same actions to a button outside of the component.
- `onStart` hands you the level of the running recording, for an [Aurora](/components/aurora/) that follows the voice.

## Styling Reference

### CSS Classes

- `.speech-input` - The control; `--capsule`, `--composer`.
- `.speech-input__bar` - One row with four columns: start, middle, side, end.
- `.speech-input__trigger`, `.speech-input__cancel-button`, `.speech-input__confirm-button`, `.speech-input__retry-button` - Buttons.
- `.speech-input__label`, `.speech-input__timer`, `.speech-input__waveform` - Text, clock and level.
- `.speech-input__icons` - Icons of a button that trade places.

### Data Attributes

- `[data-status]` on the root - `idle`, `requesting`, `recording`, `transcribing`, `ready`, `denied`, `no-speech`, `unavailable`, `failed`.
- `[data-active="true"]` on the root - Busy, or an error to answer.
- `[data-mode]` on the root - `toggle` or `hold`.
- `[data-layout="free"]` on the bar - A plain row.
- `[data-hidden="true"]` on a part - Not needed in this step.
- `[data-stopping="true"]` on the timer - The countdown is running.

## API Reference

See the [full module API](/api/rivetjs/ui/speech-input/) for every named export.

### SpeechInput

A `div` with `role="group"`. It also takes `div` attributes.

| Prop              | Type                                                         | Default        | Description                                                       |
| ----------------- | ------------------------------------------------------------ | -------------- | ----------------------------------------------------------------- |
| `onTranscribe`    | `({ audio, duration, signal }) => string \| Promise<string>` | required       | Turns the audio into text; `duration` in seconds                  |
| `onText`          | `(text) => void`                                             | -              | The text; never called for a canceled dictation                   |
| `variant`         | `"capsule" \| "composer"`                                    | `"capsule"`    | Stands alone, or sits in a toolbar                                |
| `mode`            | `"toggle" \| "hold"`                                         | `"toggle"`     | Press twice, or hold                                              |
| `silenceTimeout`  | `number`                                                     | off            | Milliseconds of silence before it stops                           |
| `maxDuration`     | `number`                                                     | `300000`       | Longest recording in milliseconds                                 |
| `shortcut`        | `string`                                                     | -              | Page shortcut, such as `"mod+shift+d"`                            |
| `deviceId`        | `string \| null`                                             | system default | Microphone to record from                                         |
| `getStream`       | `(constraints) => Promise<MediaStream \| null>`              | browser        | Opens the stream; `null` records nothing (demos)                  |
| `stream`          | `MediaStream`                                                | -              | A stream you have already; recorded, never stopped                |
| `voice`           | `VoiceSource`                                                | the stream     | Level from somewhere else, such as a demo voice                   |
| `status`          | `SpeechInputStatus`                                          | found out      | Shows this status                                                 |
| `waveformSpacing` | `"default" \| "tight"`                                       | `"default"`    | `"tight"`: thin bars close together, and more of them. Read once  |
| `isDisabled`      | `boolean`                                                    | `false`        | Turns the control off                                             |
| `onStart`         | `({ stream, voice }) => void`                                | -              | Recording started                                                 |
| `onCancel`        | `() => void`                                                 | -              | The visitor threw the dictation away                              |
| `onStatusChange`  | `(status) => void`                                           | -              | The step changed                                                  |
| `onError`         | `(error) => void`                                            | -              | The browser's error, or what `onTranscribe` threw                 |
| `controlsRef`     | `(speech) => void`                                           | -              | Hands you the dictation of `useSpeechInput`, for a button outside |
| `labels`          | `Partial<SpeechInputLabels>`                                 | English        | Your own texts, see below                                         |

### Buttons

`Trigger`, `CancelButton`, `ConfirmButton` and `RetryButton` take [Button](/components/button/) props. Children replace the icon or the text; a function gets the dictation. The name for a screen reader and the press stay.

### SpeechInput.Waveform

[Waveform](/components/waveform/) props except `variant`, `voice` and `state`. It joins the markup with the first dictation.

### SpeechInput.Bar

| Prop     | Type                | Default   | Description                                                  |
| -------- | ------------------- | --------- | ------------------------------------------------------------ |
| `layout` | `"fixed" \| "free"` | `"fixed"` | Four fixed columns, or a plain row in the order of the parts |

It also takes `div` attributes.

### SpeechInput.Label, SpeechInput.Timer

Attributes of a `span`. Children replace the text; a function gets the dictation.

### useSpeechInput

For a component of yours inside. The function children get the same, with `defaultChildren()`.

| State or action | Type                | Description                                             |
| --------------- | ------------------- | ------------------------------------------------------- |
| `status()`      | `SpeechInputStatus` | The step                                                |
| `seconds()`     | `number`            | Whole seconds of the running recording                  |
| `countdown()`   | `number`            | Seconds until it stops by itself, `0` when it does not  |
| `text()`        | `string`            | The last text                                           |
| `start()`       |                     | Asks for the microphone and records. Call it in a press |
| `finish()`      |                     | Ends the recording and transcribes it                   |
| `cancel()`      |                     | Throws the dictation away, or clears an error           |
| `retry()`       |                     | Sends the kept audio again, otherwise records again     |

### Labels

| Label               | Default                    |
| ------------------- | -------------------------- |
| `dictate`           | "Dictate"                  |
| `hint`              | "Press the mic and speak"  |
| `holdHint`          | "Hold the mic and speak"   |
| `allow`             | "Allow microphone"         |
| `recording`         | "Recording"                |
| `stop`              | "Stop recording"           |
| `cancel`            | "Cancel dictation"         |
| `transcribing`      | "Transcribing…"            |
| `tryAgain`          | "Try again"                |
| `denied`            | "Microphone access is off" |
| `noSpeech`          | "No speech detected"       |
| `unavailable`       | "Microphone unavailable"   |
| `failed`            | "Could not transcribe"     |
| `stopping(seconds)` | "Stopping in 3"            |

## Accessibility

- Space, Enter or a click starts. Focus moves to "Stop recording" and returns to the mic button afterwards. It stays where it is when the visitor moved on to another field.
- Escape discards the dictation. A dialog around the control stays open.
- In hold mode Space and Enter work like the pointer. A screen reader's click starts, and the next one stops.
- One polite live region says each step once. The countdown is announced when it starts, not every second.
- Every error has text. The crossed-out microphone is only an extra sign.

## Related Components

- [MicSelector](/components/mic-selector/): Picks the microphone it records from.
- [Waveform](/components/waveform/): The level alone.
- [PromptInput](/components/prompt-input/#voice-look): A composer with dictation and a voice look.
- [AudioPlayer](/components/audio-player/): Plays what was recorded.
