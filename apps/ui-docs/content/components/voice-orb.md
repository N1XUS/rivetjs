---
title: VoiceOrb
description: "A voice-driven orb for calls. States blend, and it pours into a smile, a heart, a check or any SVG."
template: reference
status: experimental
related: [components/voice-visualizer, components/aurora, components/transcript, components/mic-selector, components/speech-input, showcase/voice]
---

`VoiceOrb` is the face of a voice call: a ring of light that listens, thinks and speaks. Unlike the other effects it is not a layer. It is a square of its own with an accessible name. Use one orb per page, for the voice people talk to.

## Usage

```tsx
import { VoiceOrb } from "@rivetjs/ui/voice-orb";
```

::example{id=voice-orb-basic}

## Anatomy

```tsx
import { simulateVoice } from "@rivetjs/cdk/voice";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";

export default () => <VoiceOrb state="speaking" voice={simulateVoice()} />;
```

## Examples

### States

::example{id=voice-orb-states}

| State       | What you see                                   | Name                   |
| ----------- | ---------------------------------------------- | ---------------------- |
| `idle`      | A quiet ring that waits                        | Assistant is ready     |
| `listening` | The ring bends with `voice`: your microphone   | Assistant is listening |
| `thinking`  | The strands close to a circle and turn         | Assistant is thinking  |
| `speaking`  | The ring bends more: the answer                | Assistant is speaking  |
| `ended`     | The ring calms, dims and gets a little smaller | Call ended             |

States melt into each other. You can change `state` at any moment, also in the middle of a change.

### Call with a footer

::example{id=voice-orb-call}

Use this for a full voice page. The text under the orb says what happens, and the footer has the buttons: mute, use the real microphone, end the call. The demo starts with a made-up voice; the microphone opens only after you press the button.

Give `voice` one function that picks the source: the microphone while listening, the answer while speaking.

```tsx
const read = () => (state() === "listening" ? microphone.read() : answer.read());

<VoiceOrb state={state()} voice={read} />;
```

### Looks and sizes

::example{id=voice-orb-looks}

`size` is in pixels. From about 96 px the shape is easy to see; below that use [VoiceVisualizer](/components/voice-visualizer/). `glow` draws the ring as thin strands of light.

### Shapes

::example{id=voice-orb-shapes}

`shape` changes what the light draws: `"circle"`, `"smile"`, `"sad"`, `"heart"`, `"star"`, `"triangle"`, `"bolt"` or `"check"`. The state goes on inside the shape: strands still move with the voice, a mouth opens with it, and eyes blink. Named shapes bring their colours; `palette` wins over them.

### An answer in a shape

::example{id=voice-orb-answers}

It listens as a circle and answers in the shape that fits. Let the model choose from a short list next to its text, and set `shape` when the state becomes `"speaking"`.

### Your own shape

::example{id=voice-orb-draw}

`shape` also takes an SVG as text: a whole file, some of its elements, or the `d` of a path.

```tsx
import { VoiceOrb } from "@rivetjs/ui/voice-orb";

const LOGO = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M8 14q4 4 8 0"/></svg>`;

export default () => <VoiceOrb shape={LOGO} />;
```

Use an object for lines of your own, with colours and a motion:

```tsx
import { VoiceOrb, type OrbShape } from "@rivetjs/ui/voice-orb";

const KITE: OrbShape = {
  strokes: [
    {
      points: [
        [0, -10],
        [7, 0],
        [0, 12],
        [-7, 0],
      ],
      isClosed: true,
    },
  ],
  palette: { dark: ["#7dd3fc", "#a5b4fc"], light: ["#0369a1", "#4338ca"] },
  move: (time) => ({ rotate: 0.1 * Math.sin(time) }),
};

export default () => <VoiceOrb shape={KITE} />;
```

- The largest closed line becomes the body, all others its features. Without a closed line the longest one is the body, like the check.
- A line drawn by hand is closed when its ends meet: a circle with a small gap, or one that runs a little over its start. A 3, a C or a U stays open. `isClosed` in `strokes` decides it yourself.
- Features grow out of the outline and go back into it. One that both shapes have, such as an eye, glides over.
- Two small rings side by side are eyes, and the open line below them is the mouth.
- Simple drawings with thick gaps read best. At most 12 features are drawn.
- `move(time, since)` returns `x`, `y` (shares of the size), `rotate` (radians) and `scale`. Both times are in seconds; `since` starts with the shape.

### Pause, speed and names

::example{id=voice-orb-paused}

## Customization

### Tailwind CSS

::example{id=voice-orb-custom-styles}

### Global CSS

```css
@layer components {
  .voice-orb {
    --voice-orb-size: 200px;
  }
}
```

## Performance

- The shapes are a module of about 7 KB that is loaded with the first `shape`. An orb without one does not load it. Until it is there the orb is a circle, and the shape grows out of it.

- Nothing is drawn while the orb is off screen, the tab is hidden, or it is paused and settled.
- The orb draws at most 30 times a second, and 60 times while a shape changes.
- The server sends the square with its name and size, so nothing moves on the page when the drawing starts.

## Styling Reference

### CSS Classes

- `.voice-orb` - The square with the name.
- `.voice-orb__canvas` - The part that is drawn in; dims and shrinks when the call ends.

### Data Attributes

- `[data-state]` - `idle`, `listening`, `thinking`, `speaking` or `ended`.
- `[data-shape]` - Name of the shape, or `custom`.
- `[data-paused="true"]` - Motion on hold.
- `.voice-orb__canvas[data-look]` - The look being drawn (`custom` for a function).

### CSS Variables

| Variable           | Default | Description                          |
| ------------------ | ------- | ------------------------------------ |
| `--voice-orb-size` | `240px` | Width and height (written by `size`) |

Leave `size` out and set the variable in CSS to change the size at a breakpoint: `class="[--voice-orb-size:160px] sm:[--voice-orb-size:240px]"`.

## API Reference

See the [full module API](/api/rivetjs/ui/voice-orb/) for every named export.

### VoiceOrb

A `div` with `role="img"`. It also takes `div` attributes, `class` and `style`.

| Prop       | Type                                                                                   | Default      | Description                                                |
| ---------- | -------------------------------------------------------------------------------------- | ------------ | ---------------------------------------------------------- |
| `state`    | `"idle" \| "listening" \| "thinking" \| "speaking" \| "ended"`                         | `"idle"`     | What the call is doing                                     |
| `voice`    | `VoiceSource`                                                                          | -            | Level to follow while listening and speaking               |
| `size`     | `number`                                                                               | `240`        | Width and height in px                                     |
| `look`     | `"dither" \| "pixel" \| "glow" \| function`                                            | `"dither"`   | How the light is drawn                                     |
| `palette`  | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[] \| { dark, light }` | `"spectrum"` | Named palette, CSS colours in order, or one list per theme |
| `shape`    | name, SVG text or `{ strokes, palette, move }`                                         | `"circle"`   | What the light draws                                       |
| `speed`    | `number`                                                                               | `1`          | Speed factor                                               |
| `isPaused` | `boolean`                                                                              | `false`      | Holds the motion where it is                               |
| `label`    | `string`                                                                               | from `state` | Accessible name                                            |
| `labels`   | `Partial<Record<OrbState, string>>`                                                    | English      | The names of the states in another language                |

::api{symbol="@rivetjs/ui/voice-orb#VoiceOrbRootProps"}

## Accessibility

- The orb is an image whose name follows the state. Pass `label` to name your own assistant and `labels` to name each state: `labels={{ speaking: "Mila is speaking" }}`.
- The name says the state, not the shape. If the shape carries a meaning, put it in the text or in `label`.
- A changed name is not read out. Put the state in a `role="status"` line next to the orb, as the call example does.
- Show the spoken words as text too, for people who cannot hear them. [Transcript](/components/transcript/) does this.
- The orb moves for as long as the call lasts. Offer a control that sets `isPaused` (WCAG 2.2.2). The call itself goes on.
- With reduced motion the orb stands still and shows each state as one picture.

## Related Components

- [VoiceVisualizer](/components/voice-visualizer/): The same states in a few bars.
- [Aurora](/components/aurora/): Light behind a whole page.
- [Transcript](/components/transcript/): What was said.
- [MicSelector](/components/mic-selector/): Picks the microphone of the call.
- [SpeechInput](/components/speech-input/): Dictation in place of a call.
