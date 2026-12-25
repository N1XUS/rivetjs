---
title: Voice
description: "Microphone access, live levels, recording and waveform peaks."
template: guide
status: experimental
related: [foundations/audio-player, foundations/speech-input, foundations/mic-selector, foundations/effects]
---

`@rivetjs/cdk/voice` reads sound: a microphone, a call, an audio element or a file. Nothing runs on import or on the server, and no sound leaves the page unless you send it.

## Follow a microphone

```tsx check
import { formatDuration, openMicrophone, microphoneStatusOf, recordVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/cdk/button";

export function VoiceNote() {
  const text = signal("");
  let finish: (() => Promise<void>) | undefined;
  const start = async () => {
    try {
      const microphone = await openMicrophone();
      const recorder = recordVoice(microphone.stream);
      text.set("Recording");
      finish = async () => {
        const { audio, duration } = await recorder.stop();
        microphone.stop();
        text.set(`${formatDuration(duration)}, ${audio.size} bytes`);
      };
    } catch (error) {
      text.set(microphoneStatusOf(error) === "denied" ? "Allow the microphone in the browser settings." : "No microphone.");
    }
  };
  return (
    <>
      <Button onPress={start}>Record</Button>
      <Button onPress={() => finish?.()}>Stop</Button>
      <p role="status">{text()}</p>
    </>
  );
}
```

Open the microphone from a press only. Browsers refuse it otherwise, and a page that asks on load is often blocked for good.

## Levels

A `VoiceSource` is a function that returns the sound right now. Call it once for each frame you draw; it never goes through a signal.

```ts
interface VoiceFrame {
  /** 0–1 */
  readonly level: number;
  /** Five bands, low to high, 0–1 */
  readonly bands: readonly number[];
}
type VoiceSource = () => VoiceFrame;
```

| Export          | Signature                                 | Behavior                                                                      |
| --------------- | ----------------------------------------- | ----------------------------------------------------------------------------- |
| `followStream`  | `(stream: MediaStream) => VoiceInput`     | Reads a microphone or call stream. `stop()` ends the reading, not the stream. |
| `followElement` | `(audio: HTMLMediaElement) => VoiceInput` | Reads what an audio or video element plays.                                   |
| `simulateVoice` | `({ seed?, pace? }?) => VoiceSource`      | A made-up voice for demos and tests. Opens nothing.                           |

- `VoiceInput` is `{ read, stop() }`. Pass `read` as `voice` to a component. The frame object is reused, so copy numbers you want to keep.
- All readers share one `AudioContext`. It is suspended when nobody reads.
- A file from another origin needs `crossorigin` on the element and CORS headers. Without them the level stays 0 and the sound plays as usual.
- Set `crossorigin` too when an address of your own site may redirect to another origin, for example to a signed storage link. The page cannot see the redirect, and the browser would play the file as silence. The same holds if the element gets such a `src` later.

## Microphone

| Export                  | Signature                                             | Behavior                                                                                                            |
| ----------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `openMicrophone`        | `({ deviceId?, getStream? }?) => Promise<Microphone>` | Asks and opens. `stop()` ends every track. `getStream` replaces `getUserMedia`, for your own constraints or a test. |
| `microphoneStatusOf`    | `(error: unknown) => MicrophoneStatus`                | Turns the browser's error into `denied`, `empty`, `unavailable` or `unsupported`.                                   |
| `microphonePermission`  | `() => Promise<"prompt" \| "granted" \| "denied">`    | What the visitor decided earlier, without asking.                                                                   |
| `listMicrophones`       | `() => Promise<MicrophoneDevice[]>`                   | Connected devices, the default first. Empty until the microphone is allowed.                                        |
| `watchMicrophones`      | `(onChange: () => void) => () => void`                | Runs when a device is plugged in or taken away. Returns the remover.                                                |
| `microphoneConstraints` | `(deviceId?) => MediaStreamConstraints`               | The constraints `openMicrophone` uses.                                                                              |

## Recording

`recordVoice(stream, { mimeType? })` starts at once and returns `{ stop(), cancel() }`. `stop()` resolves with `{ audio, duration }`: a Blob and its length in seconds. The format depends on the browser; read it from `audio.type`. The stream stays open.

## Peaks and time

| Export             | Signature                                                                      | Behavior                                                                                                                                                                                                                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getAudioPeaks`    | `(source: string \| Blob \| ArrayBuffer, count, signal?) => Promise<number[]>` | Decodes a file and returns the loudness of `count` equal parts, 0–1. A string is fetched. Rejects when the browser cannot decode it.                                                                                                                                                                            |
| `getAudioShape`    | `(source, count, signal?) => Promise<{ peaks, duration }>`                     | The same with the length in seconds.                                                                                                                                                                                                                                                                            |
| `createAudioShape` | `({ source, crossOrigin?, maxBytes? }) => { shape(), status(), load() }`       | The same as signals, for a component. Call `load` in a client effect. Reads an address once per page, two files at a time, and leaves files over 20 MB alone, also when the server does not tell the size. Loading stops when nobody shows the file any more. `status()`: `idle`, `loading`, `ready`, `failed`. |
| `peaksOf`          | `(channels: Float32Array[], count) => number[]`                                | The same for samples you already have.                                                                                                                                                                                                                                                                          |
| `fitPeaks`         | `(peaks, count) => number[] \| undefined`                                      | Fits stored peaks to another number of bars.                                                                                                                                                                                                                                                                    |
| `formatDuration`   | `(seconds: number) => string`                                                  | `0:42`, `1:02:18`.                                                                                                                                                                                                                                                                                              |

Decoding takes the whole file into memory. Compute peaks once, after the upload, and store them. For a recording that is part of your app, [`?peaks` imports](https://rivetjs.severyn.pro/guides/assets/audio/) read them in the build.

## Bars

`drawVoiceBars(element, { state, voice })` moves the children of an element by a voice: it writes `--bar` (height, 0–1) and `--bar-light` (opacity) on each. Up to eight children show the tone now; more show the last seconds, the newest first. `voiceBarAt(state, index, count)` returns the same for a still picture, for the server and reduced motion. `stopVoiceBars(element)` ends it.

## Styled components

[Waveform](https://ui.rivetjs.severyn.pro/components/waveform/), [VoiceVisualizer](https://ui.rivetjs.severyn.pro/components/voice-visualizer/) and [AudioPlayer](https://ui.rivetjs.severyn.pro/components/audio-player/) are built on this module.
