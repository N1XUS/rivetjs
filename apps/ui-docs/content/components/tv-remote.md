---
title: TvRemote
description: "A touch pad, the volume and a few keys for a television, with or without a picture of its screen."
template: reference
status: experimental
related: [components/device-tile, components/scene-button, components/light-tile]
---

Use it to drive a television, a projector or a media box from a phone. It says what was asked for; how it gets to the television is yours.

## Usage

::example{id=tv-remote-screen}

## Anatomy

```tsx
import { TvRemote } from "@rivetjs/ui/tv-remote";

export default () => (
  <TvRemote name="TV" volume={0.3} onMove={(direction, steps) => {}} onSelect={() => {}}>
    <TvRemote.Shelves rows={[{ title: "Films", items: [{ id: "ember", title: "Ember", src: "/ember.jpg" }] }]} />
  </TvRemote>
);
```

## Examples

### Only the remote

::example{id=tv-remote-alone}

### Power without an answer

::example{id=tv-remote-power}

### Film night

::example{id=tv-remote-cinema}

## Decisions

- A swipe is one step for every 54 px. A quick one goes on by up to three. A tap is OK. The arrows on the pad do one step for people who cannot swipe.
- `children` is the picture of the screen, anything you like. `TvRemote.Shelves` is one that listens to the remote around it.
- Give a screen only if the television says what it shows. A picture that guesses is worse than none.
- In the shelves OK opens the focused picture, and on an open one it is play and pause. Down, Back or Escape closes it: it goes back to the place it came from.
- `value`, `asked` and `isUnanswered` are the power, the same as in [`createDevice`](https://cdk.rivetjs.severyn.pro/foundations/device/): pale while it was only asked, red with words when nothing came back.
- `onVolumeChange` is called while the finger moves. If your television is slow, send only the last one.
- Keys are there only for what you handle: Home, Play, Mute and Power need their callbacks.

## With other components

- [LightTile](/components/light-tile/) and [RuleSentence](/components/rule-sentence/): Let the light go down when a film starts.

## Styling Reference

### CSS Classes

- `.tv-remote` - The remote. It has no card of its own.
- `.tv-remote__screen`, `.tv-remote__screen-volume`, `.tv-remote__dark` - The picture of the screen.
- `.tv-remote__pad`, `.tv-remote__knob`, `.tv-remote__arrow` - The pad.
- `.tv-remote__volume`, `.tv-remote__level`, `.tv-remote__percent` - The volume.
- `.tv-remote__keys`, `.tv-remote__key`, `.tv-remote__status` - The keys and what they say.
- `.tv-remote__shelves`, `.tv-remote__shelf`, `.tv-remote__item`, `.tv-remote__full` - Rows of pictures.

### CSS Variables

- `--tv-remote-screen` - Height of the picture. 196px.
- `--tv-remote-item`, `--tv-remote-gap` - A picture on a shelf, and between two. 96px, 10px.

### Data Attributes

- `[data-off]` - It is off. `[data-held]` on the pad and the volume.
- `[data-state="on" | "asked" | "unanswered"]` on the power key.
- `[data-focused]` on a picture, `[data-open]` on the shelves.
- `[data-slot]`: `tv-remote`, `tv-remote-screen`, `tv-remote-shelves`.

## API Reference

See the [full module API](/api/rivetjs/ui/tv-remote/) for every named export and prop type.

### TvRemote

| Prop                       | Type                                              | Default | Description                                       |
| -------------------------- | ------------------------------------------------- | ------- | ------------------------------------------------- |
| `name`                     | `string`                                          | -       | Which television                                  |
| `children`                 | `Content`                                         | -       | The picture of the screen                         |
| `value`                    | `boolean`                                         | `true`  | It is on                                          |
| `asked`                    | `boolean`                                         | -       | What it was asked to be                           |
| `isUnanswered`             | `boolean`                                         | `false` | It did not answer                                 |
| `onPowerChange`            | `(isOn: boolean) => unknown`                      | -       | The power key                                     |
| `onMove`                   | `(direction: TvDirection, steps: number) => void` | -       | A swipe or an arrow key                           |
| `onSelect`                 | `() => void`                                      | -       | A tap on the pad, Enter                           |
| `onBack`, `onHome`         | `() => void`                                      | -       | Keys                                              |
| `onLean`                   | `(x: number, y: number) => void`                  | -       | How far the finger is on its way to the next step |
| `volume`                   | `number`                                          | -       | 0 to 1. Without it there is no bar                |
| `onVolumeChange`           | `(volume: number) => void`                        | -       | Also while the finger moves                       |
| `isMuted`, `onMutedChange` | `boolean`, `(isMuted: boolean) => void`           | -       | The key for silence                               |
| `isPlaying`, `onPlayPause` | `boolean`, `(isPlaying: boolean) => void`         | -       | The key to play                                   |
| `labels`                   | `Partial<TvRemoteLabels>`                         | English | Words in another language                         |

### TvRemote.Shelves

| Prop              | Type                                            | Default   | Description                                        |
| ----------------- | ----------------------------------------------- | --------- | -------------------------------------------------- |
| `rows`            | `{ title, items: { id, title, src }[] }[]`      | -         | One or two rows                                    |
| `focused`         | `{ row, column }`                               | -         | The focused picture, when you hold it              |
| `defaultFocused`  | `{ row, column }`                               | the first | The one at first                                   |
| `onFocusedChange` | `(focused: TvPlace, item: TvShelfItem) => void` | -         | Another one has the focus                          |
| `isOpen`          | `boolean`                                       | -         | The focused one fills the screen, when you hold it |
| `defaultOpen`     | `boolean`                                       | `false`   | At first                                           |
| `onOpenChange`    | `(isOpen: boolean, item: TvShelfItem) => void`  | -         | It was opened or closed                            |
| `progress`        | `number`                                        | -         | How much of it was seen, 0 to 1                    |

## Accessibility

- The pad takes the focus: arrow keys move, Enter or Space is OK, Escape or Backspace is Back.
- Up, Down, Left and Right are buttons too, for a finger that cannot swipe and for a screen reader.
- The volume is a slider. The focused picture is read out when it changes; the pictures themselves are hidden from a screen reader.
- With reduced motion rows jump to their place and pictures open at once.

## Related Components

- [DeviceTile](/components/device-tile/): Only on and off.
- [AudioPlayer](/components/audio-player/): Sound on this page.
