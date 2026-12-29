---
title: Speech input
description: "Dictation state machine: request, record, silence stop, transcribe, retry, hold to talk."
template: guide
status: experimental
related: [foundations/voice, foundations/mic-selector, foundations/chat]
---

`@rivetjs/cdk/speech-input` takes a visitor from a press to text. It opens the microphone, records, stops by hand, on silence or after a time limit, and hands the audio to your transcriber. You supply the markup and the transcriber.

## Import and example

```tsx check
import { onCleanup } from "@rivetjs/reactivity";
import { cancelSpeech, createSpeechState, disposeSpeech, speechStatus, toggleSpeech } from "@rivetjs/cdk/speech-input";

export function Dictation() {
  const state = createSpeechState({
    silenceTimeout: 5000,
    onTranscribe: async ({ audio, signal }) => {
      const response = await fetch("/api/transcribe", { method: "POST", body: audio, signal });
      if (!response.ok) throw new Error("Transcription failed");
      return response.text();
    },
  });
  onCleanup(() => disposeSpeech(state));
  return (
    <div>
      <button type="button" onClick={() => toggleSpeech(state)}>
        {speechStatus(state) === "recording" ? "Stop recording" : "Dictate"}
      </button>
      <button type="button" onClick={() => cancelSpeech(state)}>
        Cancel
      </button>
      <p role="status">{state.text()}</p>
    </div>
  );
}
```

## Steps

| Status | Meaning |
| --- | --- |
| `idle` | Nothing is going on |
| `requesting` | The browser is asking for the microphone |
| `recording` | Recording; `seconds` counts, `countdown` is above 0 for the last three seconds |
| `transcribing` | `onTranscribe` is running |
| `ready` | The text is in `text` |
| `denied` | The microphone is not allowed |
| `unavailable` | No microphone, it does not start, or the browser cannot record |
| `no-speech` | Nobody spoke, or the text came back empty |
| `failed` | `onTranscribe` rejected; the audio is kept and `retrySpeech` sends it again |

## Behavior

- The microphone opens only from `startSpeech`, `toggleSpeech` or `holdSpeech`. Call them from a press.
- A stream it opened stops the moment the recording ends, before the transcription. A `stream` you pass in is never stopped.
- Cancel aborts the `signal` of `onTranscribe`. A late permission or a late text is thrown away.
- Under a tenth of a second of speech counts as none, and `onTranscribe` is not called.
- In hold mode the recording ends when the pointer or key is released anywhere, when the window loses focus and when the page is hidden. A tap shorter than 300 ms records nothing.

## API

| Export | Signature / default | Behavior |
| --- | --- | --- |
| `createSpeechState` | `(props) => SpeechState` | Creates the state with the signals `seconds`, `countdown` and `text`. |
| `speechStatus` | `(state) => SpeechInputStatus` | The current step. Tracked. |
| `isSpeechActive`, `isSpeechStopped` | `(status) => boolean` | Something to cancel; something to try again. |
| `speechVoice` | `(state) => VoiceSource` | Level of the running recording, for a drawing. |
| `startSpeech` | `(state, root?) => Promise<void>` | Asks for the microphone and records. |
| `finishSpeech` | `(state, root?) => Promise<void>` | Stops and transcribes. |
| `cancelSpeech` | `(state, root?) => void` | Throws the recording or the transcription away. |
| `retrySpeech` | `(state, root?) => void` | Sends the kept audio again, or records again. |
| `toggleSpeech` | `(state, root?) => void` | Start, stop, or give up while the browser is asking. |
| `holdSpeech` | `(state, root?) => void` | Records until release. |
| `speechPressStart`, `speechPress` | `(state, …) => void` | Handlers for one button that serves both modes. |
| `speechKeyDown` | `(event, state, root?) => void` | Escape discards and does not close the dialog around it. |
| `speechShortcutKeyDown` | `(event, shortcut, state, root?) => void` | Page shortcut such as `"mod+shift+d"`. |
| `disposeSpeech` | `(state) => void` | Stops everything without calling back. |

### Options

| Option | Default | Description |
| --- | --- | --- |
| `onTranscribe` | required | `({ audio, duration, signal }) => string \| Promise<string>` |
| `onText` | - | The text of the dictation that counts |
| `mode` | `"toggle"` | `"toggle"` or `"hold"` |
| `silenceTimeout` | off | Milliseconds of silence before it stops |
| `maxDuration` | `300000` | Longest recording in milliseconds |
| `deviceId` | system default | Microphone to record from |
| `getStream` | `getUserMedia` | Opens the stream; `null` records nothing |
| `stream` | - | A stream your app has open already |
| `voice` | the stream | Level source |
| `status` | - | Shows a fixed status |
| `isDisabled` | `false` | Starts nothing |
| `onStart`, `onCancel`, `onStatusChange`, `onError` | - | Callbacks |

## Keyboard and accessibility

Pass the element around your buttons as `root` and mark them with `data-speech-trigger` and `data-speech-confirm`. Focus moves to the confirm button when the recording starts and back to the trigger afterwards. It never leaves a field the visitor moved to. Announce each step in one polite live region, and the countdown once, not every second.
