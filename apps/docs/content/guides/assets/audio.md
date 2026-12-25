---
title: Audio
description: Read the waveform and the length of a recording at build time with ?peaks imports, so the browser does not have to load and decode the file.
template: guide
status: experimental
related: [guides/assets/images, guides/tooling/vite]
---

A waveform needs to know how loud each part of a recording is. The browser can find out, but it must load and decode the whole file first. For a recording that is part of your app, Rivet reads these numbers once, when you build. The bars are then in the first HTML, and the audio file loads only when somebody presses play.

## Read MP3 files

WAV files need nothing. For MP3, install a decoder as a dev dependency. It runs in the build only and never reaches the browser:

```bash
npm install -D mpg123-decoder
```

For TypeScript, add the import types to `tsconfig.json`:

```json title="tsconfig.json"
{
  "compilerOptions": {
    "types": ["node", "@rivetjs/compiler/audio/client"]
  }
}
```

There is no option to turn on in the Vite config.

## Import the bars

Add `?peaks` to the import of the recording. You get the bars, and the length in seconds. Import the address of the file with `?url`:

```tsx
import { AudioPlayer } from "@rivetjs/ui/audio-player";
import note from "./note.mp3?url";
import peaks, { duration } from "./note.mp3?peaks";

export const Note = () => <AudioPlayer src={note} peaks={peaks} duration={duration} title="Note from Mia" />;
```

- `peaks` is a list of numbers from 0 to 1. The loudest part is 1. The list is frozen, so copy it before you change it.
- `duration` is the length in seconds.

You get 96 numbers, which is enough for the widest waveform. `Waveform` and `AudioPlayer` join them when they draw fewer bars. For another count, put `parts` before the keyword: `./note.mp3?parts=48&peaks`. Keep `peaks` last, otherwise TypeScript does not know the type of the import.

The numbers are cached, so a build decodes a recording again only after the file changed.

## Recordings your app does not know yet

An import works for files in your project. For the others:

| Recording | What to do |
| --- | --- |
| Uploaded by a user | Compute the bars once, on upload, with [`getAudioShape`](https://cdk.rivetjs.severyn.pro/foundations/voice/#peaks-and-time) and store them. |
| Just an address | Pass it as `src` and leave `peaks` out. `Waveform` and `AudioPlayer` read the bars in the browser. |
| AAC, Ogg or another format | The same: pass `src`. The import reads MP3 and WAV. |
