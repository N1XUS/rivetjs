---
title: CameraTile
description: "What a camera sees, with its last day on a track, a cover, and a button to talk."
template: reference
status: experimental
related: [components/sensor-tile, components/door-lock, components/device-tile]
---

Use it for one camera of a home. The picture is yours: a video, a canvas or an image. For a film with a play button, use [AudioPlayer](/components/audio-player/) for sound or the video element of the browser.

## Usage

::example{id=camera-tile-basic}

## Anatomy

```tsx
import { CameraTile } from "@rivetjs/ui/camera-tile";

export default () => (
  <CameraTile name="Garden" now={Date.UTC(2026, 11, 24, 13, 10)} src="/garden.jpg" events={[{ at: Date.UTC(2026, 11, 24, 11, 52), text: "A cat" }]} />
);
```

## Examples

### No answer

::example{id=camera-tile-answer}

With `isUnanswered` the last picture stays, dark, and `onRetry` gets a button. A cover that does not answer goes back up and turns its button red.

### At the front door

::example{id=camera-tile-door}

### Languages

::example{id=camera-tile-languages}

## Decisions

- The tile loads nothing. `onSeek` gives you the moment under the finger, also on the way: show a small picture there. `onSeekEnd` says where it came to rest: load the real one, and return a promise while it is on its way.
- `null` is live. Let go near the end of the track, press Live, or press Escape.
- The track stops at `events`. With a `box` the picture leans in to it and a frame stands around it.
- Marks show how much moved. Give `motion` as your recorder has it, or leave it out and there is a hill at every event.
- Covered is what the camera said, not what was asked. Until it says so the lid is pale and the picture stays. Then nothing of the picture is seen, focused or read out, and there is nothing to look back at.
- Talking needs a hold, so nobody is heard by accident. A short press says so. Return a promise from `onTalkStart` while the way to the camera is made.
- Bars follow `talkLevel`. Without it a slow wave says only that the line is open.
- `timeZone` is where the camera is, not where the reader is.

## With other components

- [DoorLock](/components/door-lock/): Look who rang, then open.
- [SensorTile](/components/sensor-tile/): Its track reads the same way.

## Styling Reference

### CSS Classes

- `.camera-tile` - The tile. It has no card of its own.
- `.camera-tile__view`, `.camera-tile__picture`, `.camera-tile__frame`, `.camera-tile__preview` - The picture and what stands around an event.
- `.camera-tile__tag`, `.camera-tile__caption`, `.camera-tile__live`, `.camera-tile__retry`, `.camera-tile__lid` - What lies over it.
- `.camera-tile__track`, `.camera-tile__mark`, `.camera-tile__needle`, `.camera-tile__ends` - The track.
- `.camera-tile__row`, `.camera-tile__talk`, `.camera-tile__bars`, `.camera-tile__cover` - The buttons.

### CSS Variables

- `--camera-tile-ratio` - Shape of the picture. 4 / 3.
- `--camera-tile-surface` - The lid.
- `--camera-tile-shade` - Behind words on the picture.

### Data Attributes

- `[data-away]` - An earlier moment is seen. `[data-held]` - A finger is on it.
- `[data-covered="asked" | "true"]`, `[data-unanswered]`, `[data-loading]` - What the camera said, or did not say.
- `[data-state]` on the buttons: `asked`, `talking`, `failed`, `unanswered`.
- `[data-slot]`: `camera-tile`, `camera-tile-picture`.

## API Reference

See the [full module API](/api/rivetjs/ui/camera-tile/) for every named export and prop type.

### CameraTile

| Prop            | Type                              | Default     | Description                                       |
| --------------- | --------------------------------- | ----------- | ------------------------------------------------- |
| `name`          | `string`                          | -           | Which camera                                      |
| `now`           | `number`                          | -           | This moment, the right end of the track           |
| `children`      | `Content`                         | -           | The picture                                       |
| `src`, `alt`    | `string`                          | -, `name`   | An image instead of children                      |
| `preview`       | `string`                          | -           | A tiny picture, soft, until the live one has come |
| `span`          | `number`                          | 24 hours    | How far the track goes back, in milliseconds      |
| `events`        | `CameraEvent[]`                   | `[]`        | `{ at, text?, box? }`: where the track stops      |
| `motion`        | `number[]`                        | from events | How much moved, 0 to 1, in even steps             |
| `at`            | `number \| null`                  | -           | The moment shown, when you hold it                |
| `onSeek`        | `(at: number \| null) => void`    | -           | The moment under the finger                       |
| `onSeekEnd`     | `(at: number \| null) => unknown` | -           | It came to rest there                             |
| `isLoading`     | `boolean`                         | `false`     | The picture is on its way                         |
| `cover`         | `DeviceState<boolean>`            | -           | The cover: `{ value, asked?, isUnanswered? }`     |
| `coveredAt`     | `number`                          | -           | Since when it is covered                          |
| `onCoverChange` | `(isCovered: boolean) => unknown` | -           | The cover was pressed                             |
| `onTalkStart`   | `() => unknown`                   | -           | The button to talk is held                        |
| `onTalkEnd`     | `() => void`                      | -           | It was let go                                     |
| `talkLevel`     | `() => number`                    | -           | Loudness of the voice, 0 to 1                     |
| `isUnanswered`  | `boolean`                         | `false`     | The camera does not answer                        |
| `answeredAt`    | `number`                          | -           | When it answered last                             |
| `onRetry`       | `() => unknown`                   | -           | Ask it again                                      |
| `timeZone`      | `string`                          | `"UTC"`     | Where the camera is                               |
| `locale`        | `string`                          | the page    | Language of the times                             |
| `labels`        | `Partial<CameraTileLabels>`       | English     | Words in another language                         |

## Accessibility

- The track is a slider. Arrow keys go a quarter of an hour, Page Up and Page Down go to the event before or after, End is live, Escape too. Moments are read with what happened then.
- The button to talk works with Space and Enter: hold the key.
- Under the closed cover the picture is hidden and `inert`. The words on it are gone for a screen reader too.
- "No answer" is read out when it happens.
- With reduced motion the picture does not lean in and the lid closes at once.

## Related Components

- [DeviceTile](/components/device-tile/): A device to switch.
- [ZoomTile](/components/zoom-tile/): A picture that grows into the page.
