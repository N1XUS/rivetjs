---
title: HomePlan
description: "A home from above or standing up, lit by its own lamps. Rooms and devices are buttons."
template: reference
status: experimental
related: [components/scene-button, components/light-pad, components/cell-switch, components/cell-slider]
---

Use it as the first thing a person sees of their home: which lamps are on, which blinds are down, where to press. Rooms, walls and furniture are plain data. The light is worked out from the walls, so it falls through an open passage and stops at a wall. For devices without a place, use a list of [CellSwitch](/components/cell-switch/) and [CellSlider](/components/cell-slider/).

## Usage

::example{id=home-plan-basic}

## Anatomy

```tsx
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { HomePlan } from "@rivetjs/ui/home-plan";

const home: HomePlanShape = {
  rooms: [{ id: "studio", name: "Studio", box: [0, 0, 160, 120] }],
  walls: [
    [0, 0, 160, 0],
    [160, 0, 160, 120],
    [0, 120, 160, 120],
    [0, 0, 0, 120],
  ],
  lamps: [{ id: "lamp", name: "Ceiling", at: [80, 60], reach: 140 }],
};

export default () => <HomePlan plan={home} states={{ lamp: { value: 0.8 } }} />;
```

## Examples

### With scenes

::example{id=home-plan-scenes}

A device that did not answer has a red ring. `states` takes what [`createDevice`](https://cdk.rivetjs.severyn.pro/foundations/device/) keeps, or the same three facts from your own store.

### Colors

::example{id=home-plan-colors}

Five colors are yours. Whether words, shadows and light are those of a light or a dark plan follows the card, not the page.

### A plan of your own

::example{id=home-plan-studio}

Lines are walls, a gap between two lines is an open passage. `room` is the open room, for buttons outside of the plan.

### A lamp in detail

::example{id=light-pad-room}

## Decisions

- The first picture is the flat plan, drawn by the server with its light. It stands up a moment after it has come into view, unless `defaultView` is `"flat"`.
- A press goes into a room. Only the devices of the open room are buttons: on the whole home they would be too small to hit.
- A finger that moves sideways turns the home, one that moves up or down scrolls the page. Let go with speed and it turns on.
- It never changes a device by itself. A press calls `onDevicePress`, and the picture changes when `states` does.
- Nothing is drawn while nothing changes, off screen or in a hidden tab.
- A room is a rectangle. A home may have any outline.

## With other components

- [SceneButton](/components/scene-button/): Several devices with one press.
- [LightPad](/components/light-pad/): Color and brightness of the lamp that was pressed.

## Styling Reference

### CSS Classes

- `.home-plan` - The card.
- `.home-plan__picture`, `.home-plan__canvas` - The first picture and the one that moves.
- `.home-plan__room`, `.home-plan__tag`, `.home-plan__text` - A room, its name and the text below.
- `.home-plan__device` - The button on a lamp, a blind or a door.
- `.home-plan__back`, `.home-plan__controls`, `.home-plan__turn` - The buttons at the top.

### CSS Variables

- `--home-plan-card` - What the plan lies on.
- `--home-plan-floor`, `--home-plan-walls`, `--home-plan-furniture`, `--home-plan-light` - The other four colors.
- `--home-plan-radius` - Corners of the card.

The first picture knows the colors of `colors` only. Colors that you set in your own CSS are there from the moment the canvas takes over.

### Data Attributes

- `[data-view="flat" | "3d"]` - The view.
- `[data-room]` - Id of the open room.
- `[data-tone="light" | "dark"]`, `[data-floor-tone]` - How dark a card or floor of your own color is.
- `[data-dragging]` - While a finger turns it.
- `[data-slot]`: `home-plan`, `home-plan-room`, `home-plan-tag`, `home-plan-text`, `home-plan-device`, `home-plan-back`, `home-plan-controls`, `home-plan-turn`.

## API Reference

See the [full module API](/api/rivetjs/ui/home-plan/) for every named export and prop type. The parts of a plan are described in [Home plan](https://cdk.rivetjs.severyn.pro/foundations/home-plan/).

| Prop            | Type                                               | Default | Description                                                      |
| --------------- | -------------------------------------------------- | ------- | ---------------------------------------------------------------- |
| `plan`          | `HomePlanShape`                                    | -       | Rooms, walls, windows, doors, lamps and furniture                |
| `states`        | `Record<string, DeviceState>`                      | -       | What is true, asked and unanswered, by the id of the device      |
| `room`          | `string \| null \| Signal \| () => string \| null` | -       | The open room, `null` for the whole home. A signal is written too |
| `defaultRoom`   | `string \| null`                                   | `null`  | The first open room, when nobody holds it                        |
| `onRoomChange`  | `(room: string \| null) => void`                   | -       | A room was opened or left                                        |
| `view`          | `"flat" \| "3d" \| Signal \| () => …`              | -       | From above or standing. A signal is written too                  |
| `defaultView`   | `"flat" \| "3d"`                                   | `"3d"`  | The first view, when nobody holds it                             |
| `onViewChange`  | `(view: "flat" \| "3d") => void`                   | -       | The view was changed                                             |
| `colors`        | `{ card?, floor?, walls?, furniture?, light? }`    | theme   | Your colors, in any form CSS knows                               |
| `daylight`      | `number`                                           | `1`     | How much sun comes through the windows, 0 to 1                   |
| `roomText`      | `(room: HomeRoom) => string \| undefined`          | -       | Under the name of a room: a temperature                          |
| `onDevicePress` | `(id: string, device: HomeDevice) => void`         | -       | Makes the devices of the open room buttons                       |
| `deviceText`    | `(device, state) => string`                        | -       | What a screen reader hears after the name of a device            |
| `hasControls`   | `boolean`                                          | `true`  | Flat / 3D and the button that turns                              |
| `labels`        | `Partial<HomePlanLabels>`                          | English | Words in another language                                        |
| `children`      | `Content`                                          | -       | Over the picture                                                 |

The value of a lamp is a `LightValue`, a number from 0 to 1 or a boolean. A blind is a number: 0 is closed. A door is a boolean: `true` is open.

## Accessibility

- Rooms and devices are buttons with names: "Kitchen, 22.0°", "Ceiling, 60%", "Blind, No answer". The picture is hidden from screen readers.
- Escape leaves a room and the focus goes back to its button.
- Everything a finger does has a button: turning, both views, the way back. On a room, the left and right arrow keys turn the home.
- With reduced motion views and rooms change at once, and a flick does not turn on.

## Related Components

- [SceneButton](/components/scene-button/): Lamps, blinds and doors together.
- [LightPad](/components/light-pad/): The light of one lamp.
- [CellSwitch](/components/cell-switch/): Devices as a list.
