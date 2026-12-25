---
title: GlowLine
description: "A bright line with a soft halo on the bottom edge of any box."
template: reference
status: experimental
related: [components/border-beam, components/aurora, components/dot-matrix, components/progress-bar, components/card]
---

`GlowLine` is a bright line with a soft halo on the bottom edge of a box. It is the quietest of the light effects: use it under a header while a page saves, or on a bar that records. When you know how much is done, use [ProgressBar](/components/progress-bar/) instead.

## Usage

::example{id=glow-line-basic}

## Anatomy

Put `GlowLine` first inside any box. It fills the box behind the content, takes over its corner radius and never catches the pointer.

```tsx
import { Card } from "@rivetjs/ui/card";
import { GlowLine } from "@rivetjs/ui/glow-line";

export default () => (
  <Card>
    <GlowLine />
    <Card.Header>
      <Card.Title>Any content</Card.Title>
    </Card.Header>
  </Card>
);
```

The parent needs no extra classes: a box that holds an effect gets its own stacking context and, unless it is positioned already, `position: relative`. A child with its own background covers the light.

## Examples

### Activity line under a header

::example{id=glow-line-header}

Use this for short work that does not block the page. The line is off at first. It sweeps with `status="thinking"` while the page saves, then `status="success"` turns it green and lets it fade. The words "Saving" and "All changes saved" stand next to the button in a `role="status"` element.

### Voice

::example{id=glow-line-voice}

Use `motion="voice"` when a full waveform would be too much. The line widens and brightens with the level.

`voice` takes a function that returns the current level. [`@rivetjs/cdk/voice`](https://cdk.rivetjs.severyn.pro/foundations/voice/) has one for a microphone stream, one for an audio element and a made-up voice for demos. The level is read once per drawn frame and never passes through a signal. Without `voice` the light breathes quietly.

### Looks

::example{id=glow-line-looks}

The halo is a few pixels high and gets lower on flat boxes. `size` makes it higher.

## Performance

- Nothing is drawn while the box is off screen, the tab is hidden, the effect is off, or it is paused and settled.
- Dots and pixels draw at most 30 times a second. All effects on a page share one frame loop.
- The server sends an empty layer. The drawing code loads when the layer comes into view.

## Styling Reference

### CSS Classes

- `.effect` - Shared layer: fills the host behind its content.
- `.glow-line` - The layer of this component.

### Data Attributes

- `[data-motion]`, `[data-status]` - The props of the same name.
- `[data-active="false"]` - Switched off.
- `[data-paused="true"]` - Motion on hold.
- `[data-look]` - The look being drawn (`custom` for a function). Present once the layer has been on screen.

### CSS Variables

| Variable           | Default         | Description                            |
| ------------------ | --------------- | -------------------------------------- |
| `--effect-success` | theme `success` | Tint of `status="success"`             |
| `--effect-error`   | theme `danger`  | Tint of `status="error"`               |
| `--effect-cell`    | -               | Dot pitch, written by the drawing code |

## API Reference

See the [full module API](/api/rivetjs/ui/glow-line/) for every named export.

### GlowLine

A `div` with `aria-hidden`. It also takes `div` attributes, `class` and `style`. Every prop may change while the line moves; the change blends.

| Prop       | Type                                                                | Default      | Description                           |
| ---------- | ------------------------------------------------------------------- | ------------ | ------------------------------------- |
| `look`     | `"dither" \| "pixel" \| "glow" \| function`                         | `"dither"`   | How the light is drawn                |
| `motion`   | `"voice" \| "pulse" \| "rotate" \| "none"`                          | `"rotate"`   | What moves the light                  |
| `palette`  | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[]` | `"spectrum"` | Named palette or CSS colours in order |
| `status`   | `"active" \| "thinking" \| "success" \| "error"`                    | `"active"`   | The thinking sweep or a result tint   |
| `size`     | `number`                                                            | `1`          | Height of the halo, as a factor       |
| `speed`    | `number`                                                            | `1`          | Speed factor                          |
| `dotSize`  | `number`                                                            | `1`          | Size factor of dots and pixels        |
| `isActive` | `boolean`                                                           | `true`       | Fades the light in and out            |
| `isPaused` | `boolean`                                                           | `false`      | Holds the motion where it is          |
| `voice`    | `VoiceSource`                                                       | -            | Level for `motion="voice"`            |

`motion="rotate"` sends the light from side to side, `"pulse"` lets it swell in the middle, `"none"` keeps it still.

::api{symbol="@rivetjs/ui/glow-line#GlowLineRootProps"}

## Accessibility

- The line is decoration and hidden from assistive technology. Say what happens in text: "Saving", "All changes saved", "Could not save".
- Motion that starts by itself and lasts longer than five seconds needs a way to stop it (WCAG 2.2.2). End the line with `isActive` when the work ends; for long work, add a button that sets `isPaused`.
- With reduced motion the line stands still. Status colours still change.
- Green and red are never the only sign of a result.

## Related Components

- [BorderBeam](/components/border-beam/)
- [Aurora](/components/aurora/)
- [DotMatrix](/components/dot-matrix/)
- [ProgressBar](/components/progress-bar/)
