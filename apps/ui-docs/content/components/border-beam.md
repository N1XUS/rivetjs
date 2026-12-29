---
title: BorderBeam
description: "Light that travels along the edge of any box: dither, pixel, glow or line look, rotating, pulsing or driven by a voice."
template: reference
status: experimental
related: [components/aurora, components/glow-line, components/prompt-input, components/agent-plan, components/card, showcase/voice]
---

Use a beam for one box that is busy or needs attention now: a running deploy, an assistant that thinks, a plan worth a look. One beam per view is usually enough.

## Usage

::example{id=border-beam-basic}

## Anatomy

Put `BorderBeam` first inside any box. It fills the box behind the content, takes over its corner radius and never catches the pointer.

```tsx
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Card } from "@rivetjs/ui/card";

export default () => (
  <Card>
    <BorderBeam />
    <Card.Header>
      <Card.Title>Deploying to production</Card.Title>
    </Card.Header>
  </Card>
);
```

The parent needs no extra classes: a box that holds an effect gets its own stacking context and, unless it is positioned already, `position: relative`.

## Examples

### Looks

::example{id=border-beam-looks}

- `dither` (default): fine dots that get denser towards the edge.
- `pixel`: small squares in a few steps of opacity.
- `glow`: soft light. With `rotate`, `pulse` or `none` it is CSS alone and the component ships no script.
- `line` is one crisp ring with moving colours, 2 px wide (`--border-beam-line`), CSS alone. It suits a field that stays lit for a while.
- A function draws your own look: `(strength, x, y, time) => opacity`.

::example{id=border-beam-glow}

The glow look on its own: no canvas and no script.

`palette` takes a name (`spectrum`, `brand`, `ocean`, `ember`, `mono`) or your own CSS colours: `palette={["teal", "coral"]}`. The named palettes have a dark and a light set; in the light theme the glow is a calmer tint.

### Any host

::example{id=border-beam-hosts}

Make the light narrower for small hosts with `size`. The light sits behind the content, so a child with its own background covers it. Lift the beam above that child with `class="z-1"`, as the avatar does.

### Status

::example{id=border-beam-status}

`success` and `error` tint the light, hold it for a moment and let it fade out. Say the result in text too; the example does it in a `role="status"` line. `thinking` sweeps the light from side to side.

### Voice

::example{id=border-beam-voice}

`voice` takes a function that returns the current level. [`@rivetjs/cdk/voice`](site:cdk/foundations/voice/) has one for a microphone stream, one for an audio element and a made-up voice for demos. The level is read once per drawn frame and never passes through a signal.

### Playground

::example{id=border-beam-playground}

Pick a host and try every option on it.

## Performance

- Nothing is drawn while the box is off screen, the tab is hidden, the beam is off, or it is paused and settled.
- Dots and pixels draw at most 30 times a second, and only the cells near the edge are computed.
- All effects on a page share one frame loop.
- The depth of the light follows the size of the host: it stays at the edge of a chip as well as of a card.
- The `line` look, and `glow` without a voice, need no script. The drawing code loads with the first look that needs it.

## Styling Reference

### CSS Classes

- `.effect` - Shared layer: fills the host behind its content.
- `.effect-beam` - The beam; declares the variables.
- `.effect-beam__glow` - The CSS light (`glow` look).
- `.effect-beam__line`, `.effect-beam__line-light` - The ring and the light behind it (`line` look).
- `.effect-beam__ring` - One of three copies of the ring: line, near light, far light.
- `.effect__canvas` - Host of the drawn looks.

### Data Attributes

- `[data-motion]`, `[data-palette]`, `[data-status]` - The props of the same name.
- `[data-active="false"]` - Switched off.
- `[data-paused="true"]` - Motion on hold.
- `.effect__canvas[data-look]` - The look being drawn (`custom` for a function).

### CSS Variables

| Variable                 | Default                | Description                            |
| ------------------------ | ---------------------- | -------------------------------------- |
| `--border-beam-size`     | `1`                    | Reach of the light (written by `size`) |
| `--border-beam-duration` | `6s`                   | One turn (written by `speed`)          |
| `--border-beam-colors`   | spectrum               | Gradient stops of the two lights       |
| `--border-beam-rim`      | spectrum               | Colours of the full ring (pulse, none) |
| `--border-beam-strength` | `0.55` light, `1` dark | Strength of the `glow` look            |
| `--effect-success`       | theme `success`        | Tint of `status="success"`             |
| `--effect-error`         | theme `danger`         | Tint of `status="error"`               |

`--border-beam-colors` and `--border-beam-rim` belong to the `glow` look. The drawn looks take their colours from `palette`.

## API Reference

See the [full module API](/api/rivetjs/ui/border-beam/) for every named export.

### BorderBeam

A `div` with `aria-hidden`. It also takes `div` attributes, `class` and `style`.

| Prop       | Type                                                                | Default      | Description                           |
| ---------- | ------------------------------------------------------------------- | ------------ | ------------------------------------- |
| `look`     | `"dither" \| "pixel" \| "glow" \| "line" \| function`               | `"dither"`   | How the light is drawn                |
| `motion`   | `"rotate" \| "pulse" \| "voice" \| "none"`                          | `"rotate"`   | What moves the light                  |
| `palette`  | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[]` | `"spectrum"` | Named palette or CSS colours in order |
| `status`   | `"active" \| "thinking" \| "success" \| "error"`                    | `"active"`   | Result tint or the thinking sweep     |
| `size`     | `number`                                                            | `1`          | Reach of the light, as a factor       |
| `speed`    | `number`                                                            | `1`          | Speed factor                          |
| `dotSize`  | `number`                                                            | `1`          | Size factor of dots and pixels        |
| `isActive` | `boolean`                                                           | `true`       | Fades the light in and out            |
| `isPaused` | `boolean`                                                           | `false`      | Holds the motion where it is          |
| `voice`    | `VoiceSource`                                                       | -            | Level for `motion="voice"`            |

Every prop may change while the light runs; the change blends. The light wanders on purpose: heads speed up and slow down, and the light reaches further in at some places than at others. `motion="none"` and the result colours stay even.

## Accessibility

- The beam is decoration and hidden from assistive technology. Write the state as text next to it.
- With reduced motion the light stands still. It still shows, and status colours still change.
- Motion that starts by itself and lasts longer than five seconds needs a way to stop it (WCAG 2.2.2). Bind `isPaused` to a control, as the playground does, or end the beam when the work ends.

## Related Components

- [Aurora](/components/aurora/)
- [GlowLine](/components/glow-line/)
- [PromptInput](/components/prompt-input/)
- [AgentPlan](/components/agent-plan/)
