---
title: TvRemote
description: "A touch pad, the volume and a few keys for a television, with or without a picture of its screen."
template: reference
status: experimental
related: [components/device-tile, components/scene-button, components/light-tile]
---

Use it to drive a television, a projector or a media box from a phone. It says what was asked for; how it gets to the television is yours.

## Usage

```tsx
import { TvRemote } from "@rivetjs/ui/tv-remote";
```

::example{id=tv-remote-basic}

## Anatomy

```tsx
<TvRemote name="Living room TV" volume={0.3}>
  <TvRemote.Screen>
    <TvRemote.Shelves rows={rows}>
      <TvRemote.Rows>{(row) => <TvRemote.Shelf row={row()}>{(item) => <TvRemote.Item item={item()} />}</TvRemote.Shelf>}</TvRemote.Rows>
      <TvRemote.Opened />
    </TvRemote.Shelves>
  </TvRemote.Screen>
  <TvRemote.Controls>
    <TvRemote.Pad>
      <TvRemote.Knob />
      <TvRemote.Arrow direction="up" />
    </TvRemote.Pad>
    <TvRemote.Volume />
  </TvRemote.Controls>
  <TvRemote.Keys>
    <TvRemote.PowerKey />
    <TvRemote.BackKey />
    <TvRemote.HomeKey />
    <TvRemote.PlayKey />
    <TvRemote.MuteKey />
    <TvRemote.Key label="Source" />
  </TvRemote.Keys>
  <TvRemote.Status />
</TvRemote>
```

Without children there are `Controls`, `Keys` and `Status`: only the remote. A screen is always yours to add, and then you write the other parts too.

A row of `rows` has `title` and `items`, and an `id` when two rows have one title. An item has `id`, `title`, `src` and any fields of yours.

## Examples

### States

::example{id=tv-remote-states}

### Power Without an Answer

::example{id=tv-remote-power}

### Controlled

::example{id=tv-remote-controlled}

### With the Screen

::example{id=tv-remote-screen}

### Shelves From Outside

::example{id=tv-remote-shelves}

Without `focused` and `isOpen` the shelves keep both themselves; `defaultFocused` and `defaultOpen` say how they start.

### Languages

::example{id=tv-remote-languages}

### Custom Keys

::example{id=tv-remote-custom-keys}

`Key` takes the props of a `button`. Keys in one `Keys` have one width.

### Custom Screen

::example{id=tv-remote-custom-screen}

`useTvRemoteScreen()` makes a component follow the remote around it. When there are several, the one that came last has it until it leaves.

### Custom Item

::example{id=tv-remote-custom-item}

### Custom Layout

::example{id=tv-remote-custom-layout}

### What It Sends

::example{id=tv-remote-alone}

### Film Night

::example{id=tv-remote-cinema}

## Customization

### Tailwind CSS

::example{id=tv-remote-custom-styles}

### Global CSS

```css
@layer components {
  .tv-remote {
    --tv-remote-screen: 240px;
    --tv-remote-item: 120px;
  }

  .tv-remote__key {
    border-radius: 12px;
  }
}
```

## Decisions

- A swipe is one step for every 54 px. A quick one goes on by up to three. A tap is OK. The arrows on the pad do one step for people who cannot swipe.
- `TvRemote.Screen` holds anything you like. The volume comes on it when it changes, and it goes dark with the television.
- Give a screen only if the television says what it shows. A picture that guesses is worse than none.
- In the shelves OK opens the focused picture, and on an open one it is play and pause. Down, Back or Escape closes it: it goes back to the place it came from.
- `value`, `asked` and `isUnanswered` are the power, the same as in [`createDevice`](site:cdk/foundations/device/): pale while it was only asked, red with words when nothing came back.
- `onVolumeChange` is called while the finger moves. If your television is slow, send only the last one.
- `Keys` draws only what you handle: Home, Play, Mute and Power need their callbacks. A key you place yourself is always there.
- When other rows come, the focus stays on its film. If the film is gone, the one in its place has it.
- `onLean` says how far the finger is on its way to the next step, for a picture that should give way before it moves.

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
- `[data-slot]`: `tv-remote`, and `tv-remote-` with `screen`, `controls`, `pad`, `knob`, `arrow`, `volume`, `keys`, `key`, `status`, `shelves`, `shelf`, `item`, `opened`.

## API Reference

See the [full module API](/api/rivetjs/ui/tv-remote/) for every named export and prop type.

### TvRemote

| Prop                       | Type                                              | Default                      | Description                                              |
| -------------------------- | ------------------------------------------------- | ---------------------------- | -------------------------------------------------------- |
| `name`                     | `string`                                          | -                            | Which television                                         |
| `children`                 | `Content \| (remote) => …`                        | `Controls`, `Keys`, `Status` | The layout. A function gets the state of `useTvRemote()` |
| `value`                    | `boolean`                                         | `true`                       | It is on                                                 |
| `asked`                    | `boolean`                                         | -                            | What it was asked to be                                  |
| `isUnanswered`             | `boolean`                                         | `false`                      | It did not answer                                        |
| `onPowerChange`            | `(isOn: boolean) => unknown`                      | -                            | The power key                                            |
| `onMove`                   | `(direction: TvDirection, steps: number) => void` | -                            | A swipe or an arrow key                                  |
| `onSelect`                 | `() => void`                                      | -                            | A tap on the pad, Enter                                  |
| `onBack`, `onHome`         | `() => void`                                      | -                            | Keys                                                     |
| `onLean`                   | `(x: number, y: number) => void`                  | -                            | How far the finger is on its way to the next step        |
| `volume`                   | `number`                                          | -                            | 0 to 1. Without it there is no bar                       |
| `onVolumeChange`           | `(volume: number) => void`                        | -                            | Also while the finger moves                              |
| `isMuted`, `onMutedChange` | `boolean`, `(isMuted: boolean) => void`           | -                            | The key for silence                                      |
| `isPlaying`, `onPlayPause` | `boolean`, `(isPlaying: boolean) => void`         | -                            | The key to play                                          |
| `formatVolume`             | `(volume: number) => string`                      | "32", spoken "32%"           | The volume in your words, seen and spoken                |
| `locale`                   | `string`                                          | the page's                   | Digits of the volume                                     |
| `labels`                   | `Partial<TvRemoteLabels>`                         | English                      | Words in another language                                |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A function as child gets the state of `useTvRemote()` unless the table says otherwise.

| Part                                               | `children`                                              | Default                             |
| -------------------------------------------------- | ------------------------------------------------------- | ----------------------------------- |
| `Screen`                                           | What the television shows                               | -                                   |
| `Controls`                                         | The pad and what stands beside it                       | `Pad`, and `Volume` with a `volume` |
| `Pad`                                              | What lies on it. Buttons keep their press               | `Knob`, four `Arrow`s               |
| `Knob`                                             | Its face                                                | A disc                              |
| `Arrow`                                            | Its icon. Takes a `direction`                           | An arrow                            |
| `Volume`                                           | What stands on the level. Also gets `defaultChildren()` | The number and a loudspeaker        |
| `Keys`                                             | A row of keys                                           | The keys that have a callback, Back |
| `PowerKey` `BackKey` `HomeKey` `PlayKey` `MuteKey` | Its icon                                                | Ours                                |
| `Key`                                              | Its icon. Takes a `label`, which is spoken              | -                                   |
| `Status`                                           | The line below                                          | "No answer", when that is so        |

### useTvRemote

For a component of yours inside. While the television is off only `togglePower()` does something.

| State or action                                           | Type                              | Description                          |
| --------------------------------------------------------- | --------------------------------- | ------------------------------------ |
| `isOn()`, `isMuted()`, `isPlaying()`                      | `boolean`                         | As the television said               |
| `volume()`                                                | `number \| undefined`             | 0 to 1                               |
| `volumeText()`                                            | `string`                          | As it stands on the bar              |
| `asked()`, `isUnanswered()`                               | `boolean \| undefined`, `boolean` | The power                            |
| `move(direction, steps?)`, `select()`, `back()`, `home()` |                                   | As the pad and the keys do           |
| `togglePlay()`, `toggleMute()`, `togglePower()`           |                                   | As the keys do                       |
| `setVolume(volume)`                                       |                                   | Calls `onVolumeChange`, ends silence |

### useTvRemoteScreen

Takes what your screen does: `move(direction, steps)`, `select()`, `back()`, `home()`, `lean(x, y)`. Leave out what it does not do. When `select` returns `true` it was used up, otherwise OK is play and pause.

### TvRemote.Shelves

| Prop              | Type                                            | Default          | Description                                                                        |
| ----------------- | ----------------------------------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| `rows`            | `{ title, items: { id, title, src }[] }[]`      | -                | One or two rows                                                                    |
| `focused`         | `{ row, column }`                               | -                | The focused picture, when you hold it                                              |
| `defaultFocused`  | `{ row, column }`                               | the first        | The one at first                                                                   |
| `onFocusedChange` | `(focused: TvPlace, item: TvShelfItem) => void` | -                | Another one has the focus                                                          |
| `isOpen`          | `boolean`                                       | -                | The focused one fills the screen, when you hold it                                 |
| `defaultOpen`     | `boolean`                                       | `false`          | At first                                                                           |
| `onOpenChange`    | `(isOpen: boolean, item: TvShelfItem) => void`  | -                | It was opened or closed                                                            |
| `progress`        | `number`                                        | -                | How much of it was seen, 0 to 1                                                    |
| `children`        | `Content \| (shelves) => …`                     | `Rows`, `Opened` | The parts. A function gets `rows()`, `item()`, `isOpen()`, `progress()`, `close()` |

| Part     | Props  | `children`                                                                                     |
| -------- | ------ | ---------------------------------------------------------------------------------------------- |
| `Rows`   | -      | `(row) => <TvRemote.Shelf row={row()} />`                                                      |
| `Shelf`  | `row`  | `(item) => <TvRemote.Item item={item()} />`                                                    |
| `Item`   | `item` | What is in its frame. A function gets `item()`, `isFocused()`, `isOpen()`, `defaultChildren()` |
| `Opened` | -      | What fills the screen. A function gets the state of the shelves and `defaultChildren()`        |

The shelves are a picture of the screen: a button on them cannot be pressed.

### TvRemoteLabels

| Label                         | Default                                   |
| ----------------------------- | ----------------------------------------- |
| `pad`                         | "Touch pad. Arrow keys move, Enter plays" |
| `up`, `down`, `left`, `right` | "Up", "Down", "Left", "Right"             |
| `volume`, `muted`             | "Volume", "Muted"                         |
| `back`, `home`                | "Back", "Home"                            |
| `play`, `pause`, `mute`       | "Play", "Pause", "Mute"                   |
| `powerOn`, `powerOff`         | "Switch on", "Switch off"                 |
| `asked`, `unanswered`         | "Asked, no answer yet", "No answer"       |

## Accessibility

- The pad takes the focus: arrow keys move, Enter or Space is OK, Escape or Backspace is Back.
- The volume is a slider: arrow keys by 5, with Shift, Page Up and Page Down by 10.
- Up, Down, Left and Right are buttons too, for a finger that cannot swipe and for a screen reader.
- The volume is a slider. The focused picture is read out when it changes; the pictures themselves are hidden from a screen reader.
- With reduced motion rows jump to their place and pictures open at once.

## Related Components

- [DeviceTile](/components/device-tile/): Only on and off.
- [LightTile](/components/light-tile/): The lamp that goes down when a film starts.
- [RuleSentence](/components/rule-sentence/): The rule for it, as a sentence.
- [AudioPlayer](/components/audio-player/): Sound on this page.
