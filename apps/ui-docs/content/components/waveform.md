---
title: Waveform
description: "Audio bars: live from a microphone or element, or a seekable recording with a playhead and time tooltip."
template: reference
status: experimental
related: [components/audio-player, components/voice-visualizer, components/slider, showcase/voice]
---

Two jobs, one look: a recording with a position, or a voice that is live now. For a complete player use [AudioPlayer](/components/audio-player/).

## Usage

```tsx
import { Waveform } from "@rivetjs/ui/waveform";
```

::example{id=waveform-basic}

## Anatomy

```tsx
import { Waveform } from "@rivetjs/ui/waveform";

export default () => (
  <Waveform peaks={[0.2, 0.8, 0.5]} duration={138} defaultValue={42}>
    <Waveform.Bars />
    <Waveform.Playhead />
  </Waveform>
);
```

Without children the bars alone are shown. The playhead belongs to recordings.

## Examples

### Disabled

::example{id=waveform-disabled}

### Events and languages

::example{id=waveform-events}

Save the position in `onChangeEnd`.

### Markers

::example{id=waveform-markers}

Children stand on the track. A button or a link among them keeps its press; everywhere else the track is the slider.

### Custom tooltip

::example{id=waveform-custom-tip}

### Live voice

::example{id=waveform-live}

`variant="live"` follows `stream` (a microphone or a call) or `voice`, any source from [`@rivetjs/cdk/voice`](site:cdk/foundations/voice/). More than eight bars show the last seconds with the newest at the end; up to eight show the tone now. A change of `state` blends into the next one.

The stream is read, never stopped: whoever opened the microphone closes it.

### From a file

::example{id=waveform-file}

With `src`, an address or a `File`, the waveform finds its bars itself. The line is flat until the waveform is on screen and has read the file, then the bars grow out of it. The length comes from the file too.

- The browser loads and decodes the whole file. That is fine for voice notes. Files over 20 MB are left alone and get even bars, and so does everybody who asked their browser to save data.
- A file from another origin needs CORS headers.
- The same address is read once per page, two files at a time.

When the file is yours, pass `peaks` and `duration` instead: the bars are in the first HTML and nothing has to run. For a recording in your project, [`import peaks, { duration } from "./note.mp3?peaks"`](https://rivetjs.severyn.pro/guides/assets/audio/) reads them in the build. For an upload, compute them once with [`getAudioShape`](site:cdk/foundations/voice/#peaks-and-time) and store them. `peaks` wins over `src`.

### Sizes, colours and spacing

::example{id=waveform-sizes}

`color="current"` takes the text colour around it. `spacing="tight"` puts thin bars close together and takes more of them, so give it more peaks too (96).

## Customization

### Tailwind CSS

::example{id=waveform-custom-styles}

### Global CSS

```css
@layer components {
  .waveform {
    --waveform-bar-width: 2px;
    --waveform-track: var(--separator);
  }

  .waveform__tip {
    @apply rounded-sm;
  }
}
```

The variables are set on the root, so give them to `.waveform` itself, not to a parent.

## Bars and width

The number of bars is fixed on the server, so nothing moves when the script starts. Bars that do not fit are hidden by CSS: evenly for a recording, the oldest first for a live voice.

| `spacing`   | Bar and gap   | Bars by default       |
| ----------- | ------------- | --------------------- |
| `"default"` | `3px` + `3px` | 64 recording, 40 live |
| `"tight"`   | `2px` + `2px` | 96 recording, 72 live |

A recording draws 96 bars at most; more peaks are joined into fewer bars.

The gap is the smallest one: the bars of a recording spread over the whole width.

## Styling Reference

### CSS Classes

- `.waveform`, sizes `--sm` `--md` `--lg`, colours `--accent` `--default` `--current`, spacing `--tight`
- `.waveform__bars`, `.waveform__bar`, `.waveform__playhead`, `.waveform__input`, `.waveform__tip`

### Data Attributes

- `[data-variant]`: `static`, `live`
- `[data-state]` on a live waveform: `idle`, `listening`, `processing`, `muted`, `playing`
- `[data-reading]` on the bars, when they come from `src`: `true` until the file is read, then `done`
- `[data-hovering]`, `[data-dragging]`, `[data-disabled="true"]` on a recording

### CSS Variables

| Variable               | Default    | Description                 |
| ---------------------- | ---------- | --------------------------- |
| `--waveform-color`     | by `color` | Played part, live bars      |
| `--waveform-track`     | `--muted`  | Part that is not played yet |
| `--waveform-bar-width` | `3px`      | Width of a bar              |
| `--waveform-gap`       | `3px`      | Space between live bars     |
| `--waveform-height`    | by `size`  | Height                      |

## API Reference

See the [full module API](/api/rivetjs/ui/waveform/) for every named export.

### Waveform

::api{symbol="@rivetjs/ui/waveform#WaveformRootProps"}

## Accessibility

- A recording is a slider with the time as its value, "0:42 of 2:18". `valueText` writes it in your language. Arrow keys move 5 seconds, or 1 second under 30 seconds; Shift with an arrow, Page Up and Page Down 10 %; Home and End to the ends.
- A live waveform is an image named after its state. Say important changes, such as a muted microphone, in text too.
- With reduced motion a live waveform shows one still picture for each state.

## Related Components

- [AudioPlayer](/components/audio-player/): A complete player around it.
- [VoiceVisualizer](/components/voice-visualizer/): Who speaks, in a few bars.
- [Slider](/components/slider/): Any other value on a track.
