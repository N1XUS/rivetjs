---
title: WaveTransition
description: "Swaps two views through a wave that starts where you press: pull, release, and colour on the edges."
template: reference
status: experimental
related: [components/morph, components/border-beam, components/generating-frame, components/button, showcase/voice]
---

Use it for one important change of the same thing: a version that goes live, a contact that is exchanged, a booking that is confirmed. Pressing pulls the content towards the button; letting go sends the new view out from there. Keep it for that one moment, and use plain updates everywhere else.

## Usage

::example{id=wave-transition-basic}

The content bends up and down as the wave passes. It never slides sideways, so text stays in its column. Hold the button to feel the pull. Slide off it before you let go and nothing changes.

## Anatomy

`From` and `To` share one cell, so the box is as large as the larger view and never changes its size. `Content` holds what bends with the wave. The trigger sits outside of it and stays still.

```tsx
import { WaveTransition } from "@rivetjs/ui/wave-transition";

export default () => (
  <WaveTransition>
    <WaveTransition.Content>
      <WaveTransition.From class="p-6">Ready to release</WaveTransition.From>
      <WaveTransition.To class="p-6">Released</WaveTransition.To>
    </WaveTransition.Content>
    <WaveTransition.Trigger>Release</WaveTransition.Trigger>
  </WaveTransition>
);
```

An `img`, `picture`, `video` or `canvas` placed directly in a view becomes its background. Each view has a background colour (`--wave-transition-surface`) that covers the other one; keep it opaque if you change it.

## Examples

### Press anywhere

Use `trigger="content"` when the whole box is the control, such as a photo that turns into its details.

::example{id=wave-transition-content}

A transparent button covers both views, so links and buttons inside them cannot be pressed. Give it a name with `triggerLabel`; without one it is named by all the text of the view that shows.

### Two boxes at once

Change `isActive` yourself when one action moves several boxes. `origin` says where each wave starts: here at the sides where the two cards meet.

::example{id=wave-transition-contacts}

`origin` takes `"center"`, `"top"`, `"bottom"`, `"start"`, `"end"` or a share of the box, `{ x: 1, y: 0.4 }`.

### Looks, colours, pace

::example{id=wave-transition-looks}

`look` takes `dither`, `pixel`, `glow` or your own function `(strength, x, y, time) => opacity`. `palette` takes a name or your own CSS colours in order. `duration` is a factor for the wave; the pull keeps its own pace.

## With other components

### Wait for the server

With a value or an accessor in `isActive`, nothing changes until you change it. Send the request in `onChange` and set the state when the answer is in: the press springs back, a [BorderBeam](/components/border-beam/) shows that the box is busy, and the wave leaves from the button once the state follows.

::example{id=wave-transition-server}

## Browser differences

The picture is not the same everywhere:

- **Chrome, Edge, Firefox**: the content bends like glass. An SVG filter moves red, green and blue apart at the edge of the wave.
- **Safari**: no bending and no colour split. Safari cannot run that filter smoothly, so the content stretches towards the press and blurs instead. The front, the light, the colours and the timing are the same.
- **Slow devices**: a page that shows five late frames in its waves switches to the Safari version for the next wave. It never switches in the middle of one.

The filter reads small images that the page makes itself. With a Content Security Policy, allow them with `img-src data:`. If they are blocked, the views still change.

## Performance

- Nothing is created before the first press: no canvas, no filter, no listener on the page.
- Drawing runs only while a wave does. A box that is out of sight changes its views at once.
- The filter works on every pixel of the box. Keep it at the size of a card or a phone screen, not a full desktop page.

## Styling Reference

### CSS Classes

- `.wave-transition` - The box: radius, background, shadow.
- `.wave-transition__content` - Holds both views; this is what bends.
- `.wave-transition__view` - One view.
- `.wave-transition__trigger` - Places the Button on the bottom edge.
- `.wave-transition__cover` - The button of `trigger="content"`.
- `.wave-transition__light` - Host of the light.

### Data Attributes

- `[data-active="true"]` - `To` is the current view.
- `[data-waving]` - A pull or a wave is running.
- `[data-disabled="true"]` - The button is off.

### CSS Variables

| Variable                    | Default                | Description                                                  |
| --------------------------- | ---------------------- | ------------------------------------------------------------ |
| `--wave-transition-radius`  | `--radius-3xl`         | Corner radius of the box                                     |
| `--wave-transition-surface` | `--surface`            | Background of the box and of both views                      |
| `--wave-transition-inset`   | `16px`                 | Space between the trigger and the edge                       |
| `--wave-transition-reserve` | trigger height + inset | Space the views keep free for the trigger, `0px` without one |
| `--wave-transition-bleed`   | `28px`                 | How far the views continue past the edge, for the bending    |

An element that you place yourself against the edge of a view needs the same bleed: `-inset-7` instead of `inset-0`.

## API Reference

See the [full module API](/api/rivetjs/ui/wave-transition/) for every named export.

### WaveTransition

Also takes `div` attributes, `class` and `style`.

| Prop            | Type                                                                | Default      | Description                                                    |
| --------------- | ------------------------------------------------------------------- | ------------ | -------------------------------------------------------------- |
| `isActive`      | `boolean \| Signal<boolean> \| (() => boolean)`                     | -            | `true` shows `To`. A Signal is written on a press              |
| `defaultActive` | `boolean`                                                           | `false`      | View to start with, when the box keeps its own state           |
| `onChange`      | `(isActive: boolean) => void`                                       | -            | Runs when the views change, about 0.2 s after a quick press    |
| `trigger`       | `"button" \| "content"`                                             | `"button"`   | What starts the wave                                           |
| `triggerLabel`  | `string`                                                            | -            | Name of the covering button of `trigger="content"`             |
| `origin`        | `"center" \| "top" \| "bottom" \| "start" \| "end" \| { x, y }`     | `"center"`   | Start of the wave when `isActive` changes without a press      |
| `look`          | `"dither" \| "pixel" \| "glow" \| function`                         | `"dither"`   | How the light is drawn                                         |
| `palette`       | `"spectrum" \| "brand" \| "ocean" \| "ember" \| "mono" \| string[]` | `"spectrum"` | Named palette or CSS colours in order                          |
| `duration`      | `number`                                                            | `1`          | Length of the wave as a factor                                 |
| `isDisabled`    | `boolean`                                                           | `false`      | Turns the button off. A changed `isActive` still runs the wave |

A press while a wave crosses the box waits for it. Two such presses cancel each other out.

### WaveTransition.Content

A `div` around `From` and `To`.

### WaveTransition.From, WaveTransition.To

A `div` each. `From` shows while `isActive` is `false`, `To` while it is `true`.

### WaveTransition.Trigger

A [Button](/components/button/) with all its props.

## Accessibility

- The hidden view is `inert`: no focus, not read out. This is already so in the server's HTML.
- If focus is inside the view that leaves, it moves to the view that arrives.
- Keys and screen readers have nothing to hold, so they get a short pull and then the wave.
- The change is not announced by itself. Let the button's text change with the state, as in the first example, or add a `role="status"` line, as the contacts do.
- With reduced motion there is no pull and no wave; the views cross-fade in 200 ms.

## Related Components

- [Morph](/components/morph/)
- [BorderBeam](/components/border-beam/)
- [GeneratingFrame](/components/generating-frame/)
- [Button](/components/button/)
