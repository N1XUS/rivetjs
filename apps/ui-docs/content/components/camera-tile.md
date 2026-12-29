---
title: CameraTile
description: "What a camera sees, with its last day on a track, a cover, and a button to talk."
template: reference
status: experimental
related: [components/sensor-tile, components/door-lock, components/device-tile]
---

Use it for one camera of a home. The picture is yours: a video, a canvas or an image. For a film with a play button, use [AudioPlayer](/components/audio-player/) for sound or the video element of the browser.

The behaviour alone, for your own markup: [`@rivetjs/cdk/camera-tile`](site:cdk/foundations/camera-tile/).

## Usage

```tsx
import { CameraTile } from "@rivetjs/ui/camera-tile";
```

::example{id=camera-tile-basic}

## Anatomy

```tsx
import { CameraTile } from "@rivetjs/ui/camera-tile";

export default () => (
  <CameraTile name="Garden" now={Date.UTC(2026, 11, 24, 13, 10)} events={[{ at: Date.UTC(2026, 11, 24, 11, 52), text: "A cat" }]}>
    <CameraTile.View>
      <CameraTile.Picture>
        <img alt="Garden" src="/garden.jpg" />
      </CameraTile.Picture>
      <CameraTile.Overlay>
        <CameraTile.Shade />
        <CameraTile.Tag />
        <CameraTile.Caption />
        <CameraTile.LiveButton />
        <CameraTile.RetryButton />
      </CameraTile.Overlay>
      <CameraTile.Lid />
    </CameraTile.View>
    <CameraTile.Track>
      <CameraTile.Thumbnail />
    </CameraTile.Track>
    <CameraTile.Actions>
      <CameraTile.TalkButton />
      <CameraTile.CoverButton />
    </CameraTile.Actions>
  </CameraTile>
);
```

Without children the tile draws `View`, `Track` and `Actions` with what is in them, and the picture is `picture` or `src`. A `Thumbnail` is there only when you write it. Every part may be left out: without a `Track` nothing is looked back at.

## Examples

### No answer

::example{id=camera-tile-answer}

With `isUnanswered` the last picture stays, dark, and `onRetry` gets a button. A cover that does not answer goes back up and turns its button red.

### At the front door

::example{id=camera-tile-door}

### Custom Picture

::example{id=camera-tile-custom-picture}

`picture` is a function: it gets the state, and its element stays the same from the first page on. A player in a wrapper fills the frame with `data-fill` on the wrapper. Its own buttons and sliders keep their presses.

### Custom Overlay

::example{id=camera-tile-custom-overlay}

What stands in the `Overlay` goes under the cover together with the picture. Buttons in it work; everywhere else a finger reaches the picture.

### Custom Actions

::example{id=camera-tile-custom-actions}

`useCameraTile()` gives a component of yours the moment that is seen, and goes to another one.

### Thumbnail

::example{id=camera-tile-thumbnail}

### Languages

::example{id=camera-tile-languages}

## Customization

### Tailwind CSS

::example{id=camera-tile-custom-styles}

### Global CSS

```css
@layer components {
  .camera-tile {
    --camera-tile-ratio: 16 / 9;
    --camera-tile-surface: var(--accent-soft);
  }

  .camera-tile__tag {
    @apply font-mono;
  }
}
```

## Decisions

- The tile loads nothing. `onSeek` gives you the moment under the finger, also on the way: show a small picture there. `onSeekEnd` says where it came to rest: load the real one, and return a promise while it is on its way.
- `null` is live. Let go near the end of the track, press Live, or press Escape.
- The track stops at `events`. With a `box` the picture leans in to it and a frame stands around it.
- An arrow key goes back from live by one step. Only for a finger the end of the track is live.
- `isLoading` keeps the soft picture until the right one is there. A promise from `onSeekEnd` does the same.
- Marks show how much moved. Give `motion` as your recorder has it, or leave it out and there is a hill at every event.
- Covered is what the camera said, not what was asked. Until it says so the lid is pale and the picture stays. Then nothing of the picture is seen, focused or read out, and there is nothing to look back at.
- Talking needs a hold, so nobody is heard by accident. A short press says so. Return a promise from `onTalkStart` while the way to the camera is made.
- Bars follow `talkLevel`. Without it a slow wave says only that the line is open.
- `preventDefault()` in an `onClick` or `onKeyDown` of yours keeps our part from acting. Looking back and holding to talk are no clicks: leave the part out, or give the button `disabled`.
- `disabled` on `TalkButton` keeps the microphone closed for a finger and for a key.
- `timeZone` is where the camera is, not where the reader is.

## Styling Reference

### CSS Classes

- `.camera-tile` - The tile. It has no card of its own.
- `.camera-tile__view`, `.camera-tile__picture`, `.camera-tile__frame`, `.camera-tile__preview` - The picture and what stands around an event.
- `.camera-tile__tag`, `.camera-tile__caption`, `.camera-tile__live`, `.camera-tile__retry`, `.camera-tile__lid` - What lies over it.
- `.camera-tile__track`, `.camera-tile__mark`, `.camera-tile__needle`, `.camera-tile__ends`, `.camera-tile__thumbnail` - The track.
- `.camera-tile__row`, `.camera-tile__talk`, `.camera-tile__bars`, `.camera-tile__cover` - The buttons.

### CSS Variables

- `--camera-tile-ratio` - Shape of the picture. 4 / 3.
- `--camera-tile-surface` - The lid.
- `--camera-tile-shade` - Behind words on the picture.

### Data Attributes

- `[data-away]` - An earlier moment is seen. `[data-held]` - A finger is on it.
- `[data-covered="asked" | "true"]`, `[data-unanswered]`, `[data-loading]` - What the camera said, or did not say.
- `[data-state]` on the buttons: `asked`, `talking`, `failed`, `unanswered`.
- `[data-icon="on" | "off"]` - The two icons of the cover button.
- `[data-fill]` - Give it to a wrapper of yours that fills the frame.
- `[data-slot]`: `camera-tile`, `camera-tile-picture`.

## API Reference

See the [full module API](/api/rivetjs/ui/camera-tile/) for every named export and prop type.

### CameraTile

| Prop            | Type                                             | Default     | Description                                       |
| --------------- | ------------------------------------------------ | ----------- | ------------------------------------------------- |
| `name`          | `string`                                         | -           | Which camera                                      |
| `now`           | `number`                                         | -           | This moment, the right end of the track           |
| `picture`       | `(state: CameraTileState) => Content`            | -           | The picture: a video, a canvas, an image          |
| `src`, `alt`    | `string`                                         | -, `name`   | An image instead of `picture`                     |
| `children`      | `Content \| (state: CameraTileState) => Content` | parts       | The layout                                        |
| `preview`       | `string`                                         | -           | A tiny picture, soft, until the live one has come |
| `span`          | `number`                                         | 24 hours    | How far the track goes back, in milliseconds      |
| `events`        | `CameraEvent[]`                                  | `[]`        | `{ at, text?, box? }`: where the track stops      |
| `motion`        | `number[]`                                       | from events | How much moved, 0 to 1, in even steps             |
| `at`            | `number \| null`                                 | -           | The moment shown, when you hold it                |
| `onSeek`        | `(at: number \| null) => void`                   | -           | The moment under the finger                       |
| `onSeekEnd`     | `(at: number \| null) => unknown`                | -           | It came to rest there                             |
| `isLoading`     | `boolean`                                        | `false`     | The picture is on its way                         |
| `cover`         | `DeviceState<boolean>`                           | -           | The cover: `{ value, asked?, isUnanswered? }`     |
| `coveredAt`     | `number`                                         | -           | Since when it is covered                          |
| `onCoverChange` | `(isCovered: boolean) => unknown`                | -           | The cover was pressed                             |
| `onTalkStart`   | `() => unknown`                                  | -           | The button to talk is held                        |
| `onTalkEnd`     | `() => void`                                     | -           | It was let go                                     |
| `talkLevel`     | `() => number`                                   | -           | Loudness of the voice, 0 to 1                     |
| `isUnanswered`  | `boolean`                                        | `false`     | The camera does not answer                        |
| `answeredAt`    | `number`                                         | -           | When it answered last                             |
| `onRetry`       | `() => unknown`                                  | -           | Ask it again                                      |
| `timeZone`      | `string`                                         | `"UTC"`     | Where the camera is                               |
| `locale`        | `string`                                         | the page    | Language of the times                             |
| `labels`        | `Partial<CameraTileLabels>`                      | English     | Words in another language                         |

### Parts

Every part takes `class`, `style`, `ref`, attributes and handlers of its element.

| Part                        | What it is                                     | Its function child gets                   |
| --------------------------- | ---------------------------------------------- | ----------------------------------------- |
| `View`                      | The frame. A finger on it goes through the day | `CameraTileState`                         |
| `Picture`                   | Leans in to an event                           | `CameraTileState`                         |
| `Overlay`                   | Over the picture, goes with it under the cover | the state and `defaultChildren()`         |
| `Shade`                     | Darkens the edges behind words                 | no children                               |
| `Tag`                       | The time, or what the camera does              | the state and `defaultChildren()`         |
| `Caption`                   | What the event was                             | `CameraTileState`                         |
| `LiveButton`, `RetryButton` | There while they can do something              | `CameraTileState`                         |
| `Lid`                       | The closed cover                               | the state and `defaultChildren()`         |
| `Track`                     | Marks, needle and slider, and your `Thumbnail` | `CameraTileState`                         |
| `Thumbnail`                 | Goes with the needle and stops at the ends     | `CameraTileState`                         |
| `Actions`                   | The row of buttons                             | `CameraTileState`                         |
| `TalkButton`, `CoverButton` | Hold to talk, close the cover                  | the state, `label()`, `defaultChildren()` |

### CameraTileState and useCameraTile()

The hook works in any component inside of a `CameraTile`.

| Member                                      | What it is                                      |
| ------------------------------------------- | ----------------------------------------------- |
| `at()`, `isLive()`                          | The moment that is seen, `null` for live        |
| `text()`                                    | The moment in words, as in the corner           |
| `event()`                                   | The event the track stands at                   |
| `isSeeking()`                               | A finger is on the track or the picture         |
| `seek(at)`, `goLive()`                      | Goes there. `onSeek` and `onSeekEnd` are called |
| `isTalking()`                               | The line is open                                |
| `isCovered()`, `asked()`                    | What the camera said, and what it was asked for |
| `setCovered(isCovered)`                     | Asks for it, as the button does                 |
| `isUnanswered()`, `isRetrying()`, `retry()` | No answer, and another try                      |

### Labels

| Label                                | Default                                  |
| ------------------------------------ | ---------------------------------------- |
| `live`, `goingLive`, `now`           | Live, Going live, Now                    |
| `track`                              | Look back                                |
| `cover`, `uncover`                   | Cover, Uncover                           |
| `covering`, `uncovering`             | Covering, Uncovering                     |
| `covered`                            | `(since) => "Covered since 15:10"`       |
| `coverUnanswered`                    | No answer                                |
| `talk`, `connecting`, `talking`      | Hold to talk, Connecting, Talking        |
| `keepHolding`                        | Keep holding                             |
| `talkFailed`                         | Could not connect                        |
| `unanswered`                         | `(since) => "No answer since 14:02"`     |
| `retry`, `asking`, `stillUnanswered` | Try again, Asking again, Still no answer |

## Accessibility

- The track is a slider. Arrow keys go a quarter of an hour, Shift with an arrow, Page Up and Page Down go to the event before or after, End is live, Escape too. Moments are read with what happened then.
- The button to talk works with Space and Enter: hold the key.
- A `Tag`, a `Caption` and a `Thumbnail` are hidden from screen readers: the slider says the same words. Name buttons of yours.
- Under the closed cover the picture is hidden and `inert`. The words on it are gone for a screen reader too.
- "No answer" is read out when it happens.
- With reduced motion the picture does not lean in and the lid closes at once.

## Related Components

- [DoorLock](/components/door-lock/): Look who rang, then open.
- [SensorTile](/components/sensor-tile/): Its track reads the same way.
- [DeviceTile](/components/device-tile/): A device to switch.
- [ZoomTile](/components/zoom-tile/): A picture that grows into the page.
