---
title: HomePlan
description: "A home from above or standing up, lit by its own lamps, with floors and drawings of your own. Rooms and devices are buttons."
template: reference
status: experimental
related: [components/scene-button, components/light-pad, components/cell-switch, components/cell-slider]
---

Use it as the first thing a person sees of their home: which lamps are on, which blinds are down, where to press. Rooms, walls and furniture are plain data. The light is worked out from the walls, so it falls through an open passage and stops at a wall. For devices without a place, use a list of [CellSwitch](/components/cell-switch/) and [CellSlider](/components/cell-slider/). The behaviour alone, for your own markup: [`@rivetjs/cdk/home-plan`](site:cdk/foundations/home-plan/).

## Usage

```tsx
import { HomePlan } from "@rivetjs/ui/home-plan";
```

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

export default () => (
  <HomePlan plan={home} states={{ lamp: { value: 0.8 } }}>
    <HomePlan.Rooms>
      {(room) => (
        <>
          <HomePlan.Room room={room()} />
          <HomePlan.RoomTag room={room()} />
        </>
      )}
    </HomePlan.Rooms>
    <HomePlan.Devices>{(device) => <HomePlan.Device device={device()} />}</HomePlan.Devices>
    <HomePlan.Marker at={[40, 30]}>Here</HomePlan.Marker>
    <HomePlan.BackButton />
    <HomePlan.Controls>
      <HomePlan.TurnButton />
      <HomePlan.ViewSwitch />
    </HomePlan.Controls>
    <HomePlan.Overlay />
  </HomePlan>
);
```

Without children the root draws `Rooms`, `Devices` (when there is `onDevicePress`), `BackButton` and `Controls`. The picture itself is always there. `Rooms` and `Devices` without children draw one of each. `room` and `device` take what the function hands over, or an id.

A house with floors, layers and zoom have parts of their own. Without children they are there when the plan or a prop asks for them:

```tsx
import type { HomeHouse } from "@rivetjs/cdk/home-plan";
import { HomePlan } from "@rivetjs/ui/home-plan";
import type { HomePlanLayer } from "@rivetjs/ui/home-plan";

export default (props: { house: HomeHouse; layers: HomePlanLayer[] }) => (
  <HomePlan plan={props.house} layers={props.layers}>
    <HomePlan.Floors>
      {(floor) => (
        <>
          <HomePlan.Floor floor={floor()} />
          <HomePlan.FloorTag floor={floor()} />
        </>
      )}
    </HomePlan.Floors>
    <HomePlan.Rooms />
    <HomePlan.Stairs>{(from, to) => <HomePlan.StairsButton from={from} to={to} />}</HomePlan.Stairs>
    <HomePlan.Layers />
    <HomePlan.Title />
    <HomePlan.BackButton />
    <HomePlan.FloorRail>
      <HomePlan.FloorPicker>{(floor) => <HomePlan.FloorButton floor={floor()} />}</HomePlan.FloorPicker>
      <HomePlan.WholeButton />
    </HomePlan.FloorRail>
    <HomePlan.ZoomControls />
  </HomePlan>
);
```

### The plan

| Field       | What it is                                                                             |
| ----------- | -------------------------------------------------------------------------------------- |
| `rooms`     | `{ id, name, box, labelAt? }`. A box is left, top, right, bottom, in units of your own |
| `walls`     | Lines, `[x, y, x, y]`. A gap between two is an open passage                            |
| `lamps`     | `{ id, name, at, reach, kind? }`                                                       |
| `blinds`    | `{ id, name, windows }`                                                                |
| `windows`   | Windows without a blind                                                                |
| `doors`     | `{ id, name, line }`                                                                   |
| `furniture` | `{ box, height, corner?, isOnTop?, shade? }`                                           |

### A house and layers

`plan` also takes a house: `{ floors, stairs? }`, the lowest floor first. Ids are unique in the whole house.

| Field    | What it is                                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------------------- |
| `floors` | Each one a plan as above, with `id`, `name` and, for its button, `short?`: one or two letters                 |
| `stairs` | `{ box, from, rooms, to? }`: from which floor they go up, and the ids of the rooms at the lower and upper end |

A layer is a drawing of yours. Every field may be left out.

| Field                 | What it is                                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `floor(brush, floor)` | Draws on the floor, below walls and furniture. In a house once for each floor that is seen                                                              |
| `things`              | `{ box, height?, room?, floor?, draw(brush), label?, onPress? }`: stand in the house, walls and furniture hide them. With `onPress` a thing is a button |
| `pins`                | `{ at, height?, floor?, text?, children? }`: your markup at a point of the house. It never leaves the card                                              |
| `frame(seconds)`      | Runs before a picture. Return `true` while there is more to come                                                                                        |
| `isShown()`           | The layer comes and goes. `brush.share` says how far it is                                                                                              |
| `isAlone`             | Furniture sinks and the lamps go down while it is shown                                                                                                 |

What a brush can do is described in [Home plan](site:cdk/foundations/home-plan/#drawings-of-your-own).

## Examples

### Several Floors

::example{id=home-plan-floors}

### The Whole House

::example{id=home-plan-whole}

### Controlled Floor

::example{id=home-plan-floors-controlled}

An open room brings its own floor. `floor` is where you are when the room is left.

### Your Own Drawing

::example{id=home-plan-layers}

### Something That Moves and Can Be Pressed

::example{id=home-plan-wifi}

Read signals inside of a layer and it is drawn again when they change. For values that are no signals call `redraw()` of `useHomePlan()`.

### Zoom

::example{id=home-plan-zoom}

A house can always be zoomed, unless `isZoomable` is `false`.

### Colors

::example{id=home-plan-colors}

Five colors are yours. Whether words, shadows and light are those of a light or a dark plan follows the card, not the page.

### Controlled

::example{id=home-plan-controlled}

`room` is the open room, `null` for the whole home. A signal in `room` or `view` is written too, and needs no callback.

### Your Own Plan

::example{id=home-plan-studio}

`plan` may change at any time: another home, a wall that moved, a lamp more. The turn, the view, the open room and what is on stay, by id.

### Custom Tags

::example{id=home-plan-custom-tags}

`defaultChildren()` is the name and the text as we draw them.

### Markers

::example{id=home-plan-markers}

A `Marker` stands at a place of the plan and moves with it. It hides while another room is open. It moves where `at` says at once: for a glide, change `at` with a spring.

### Custom Layout

::example{id=home-plan-custom-layout}

What stands in an `Overlay` keeps its presses, drags and keys. `useHomePlan()` gives a component of yours the open room, and opens, turns and leaves.

### Custom Floor Buttons

::example{id=home-plan-custom-floors}

`isLit` is the dot. A `FloorButton` keeps its keys and its name whatever you put into it.

### Scenes

::example{id=home-plan-scenes}

A device that did not answer has a red ring. `states` takes what [`createDevice`](site:cdk/foundations/device/) keeps, or the same three facts from your own store.

### Heating

::example{id=home-plan-heating}

Pipes, radiators and the boiler are a layer of the app: `layer.ts` draws, `heating.ts` knows where the water is.

[LightPad](/components/light-pad/) has the story of one lamp of the plan in detail.

## Customization

### Tailwind CSS

::example{id=home-plan-custom-styles}

### Global CSS

```css
@layer components {
  .home-plan {
    --home-plan-radius: 10px;
    --home-plan-furniture: color-mix(in oklab, var(--accent) 25%, var(--background));
  }

  .home-plan__tag {
    @apply font-mono uppercase;
  }
}
```

The variables are set on the root, so give them to `.home-plan` itself, not to a parent. The first picture knows the colors of `colors` only: colors from your own CSS are there from the moment the canvas takes over.

## Decisions

- The first picture is the flat plan, drawn by the server with its light. It stands up a moment after it has come into view, unless `defaultView` is `"flat"`.
- A press goes into a room. Only the devices of the open room are buttons: on the whole home they would be too small to hit.
- A finger that moves sideways turns the home, one that moves up or down scrolls the page. Let go with speed and it turns on.
- It never changes a device by itself. A press calls `onDevicePress`, and the picture changes when `states` does.
- Nothing is drawn while nothing changes, off screen or in a hidden tab.
- A room is a rectangle. A home may have any outline.
- `HomePlan.Room` takes no children: it is cut to the shape of its room. What is seen of a room is its `RoomTag`.
- `preventDefault()` in an `onClick` or `onKeyDown` of yours keeps our part from acting. A finger that turns the home is no click: put what it must not turn into an `Overlay`.
- The flat plan leaves room at the top only while there are `Controls`.
- The buttons for the floors can be pulled: the house follows the finger and lands on the floor that the release was heading for. Several floors on the way are passed, not jumped over.
- Going to another floor leaves the open room. Taking stairs opens the room at their other end.
- A thing of a layer that belongs to a room can be pressed from the whole floor too. `onPress` gets the open room and `openRoom`, so it can go there first.
- A layer that moves does not count as a move of the house: rooms stay buttons meanwhile.
- One finger moves the picture only when it is closer than the whole house. Two fingers that pinch far out leave the open room.
- `layers` keeps drawings by their identity. Make the array once, outside of what runs again.

## Styling Reference

### CSS Classes

- `.home-plan` - The card.
- `.home-plan__picture`, `.home-plan__canvas` - The first picture and the one that moves.
- `.home-plan__room`, `.home-plan__tag`, `.home-plan__text` - A room, its name and the text below.
- `.home-plan__device` - The button on a lamp, a blind or a door.
- `.home-plan__marker`, `.home-plan__overlay` - What you put on the plan, and over it.
- `.home-plan__back`, `.home-plan__controls`, `.home-plan__turn`, `.home-plan__view` - The buttons at the top.
- `.home-plan__title`, `.home-plan__name`, `.home-plan__note` - Where you are, and the line below.
- `.home-plan__rail`, `.home-plan__floors`, `.home-plan__mark`, `.home-plan__floor-button`, `.home-plan__dot`, `.home-plan__whole` - The buttons at the side of a house.
- `.home-plan__floor`, `.home-plan__floor-tag` - A floor of the whole house and its name.
- `.home-plan__stairs` - The button on the stairs of the open room.
- `.home-plan__thing`, `.home-plan__pin` - The button of a thing and the plate of a pin.
- `.home-plan__zoom`, `.home-plan__zoom-button`, `.home-plan__zoom-value` - Farther, how close it is, closer.

### CSS Variables

- `--home-plan-card` - What the plan lies on.
- `--home-plan-floor`, `--home-plan-walls`, `--home-plan-furniture`, `--home-plan-light` - The other four colors.
- `--home-plan-radius` - Corners of the card.
- `--home-plan-quiet`, `--home-plan-soft`, `--home-plan-pill` - Second line, quiet fills, and what buttons over the picture stand on.
- `--home-plan-dot` - The dot of a floor button.
- `--home-plan-pressed`, `--home-plan-on-pressed` - The button of the whole house while it is pressed.

### Data Attributes

- `[data-view="flat" | "3d"]` - The view.
- `[data-room]` - Id of the open room.
- `[data-tone="light" | "dark"]`, `[data-floor-tone]` - How dark a card or floor of your own color is.
- `[data-dragging]` - While a finger turns or moves it.
- `[data-zoomed]` - It is closer than the whole picture.
- `[data-large]` - It has floors, layers or zoom. `[data-floors]` - How many floors. `[data-whole]` - All of them are shown.
- `[data-away]` - On a tag, a device, a marker, a pin or stairs that are not shown now.
- `[data-lit="on" | "lost"]` - On the dot of a floor.
- `[data-slot]`: `home-plan`, `home-plan-room`, `home-plan-tag`, `home-plan-text`, `home-plan-device`, `home-plan-marker`, `home-plan-overlay`, `home-plan-back`, `home-plan-controls`, `home-plan-turn`, `home-plan-title`, `home-plan-rail`, `home-plan-floors`, `home-plan-mark`, `home-plan-floor-button`, `home-plan-dot`, `home-plan-whole`, `home-plan-floor`, `home-plan-floor-tag`, `home-plan-stairs`, `home-plan-thing`, `home-plan-pin`, `home-plan-zoom`, `home-plan-closer`, `home-plan-farther`, `home-plan-zoom-value`.

## API Reference

See the [full module API](/api/rivetjs/ui/home-plan/) for every named export and prop type. The parts of a plan are described in [Home plan](site:cdk/foundations/home-plan/).

### HomePlan

| Prop            | Type                                               | Default | Description                                                       |
| --------------- | -------------------------------------------------- | ------- | ----------------------------------------------------------------- |
| `plan`          | `HomePlanShape \| HomeHouse`                       | -       | Rooms, walls, lamps and so on, or `{ floors, stairs }`            |
| `states`        | `Record<string, DeviceState>`                      | -       | What is true, asked and unanswered, by the id of the device       |
| `room`          | `string \| null \| Signal \| () => string \| null` | -       | The open room, `null` for the whole home. A signal is written too |
| `defaultRoom`   | `string \| null`                                   | `null`  | The first open room, when nobody holds it                         |
| `onRoomChange`  | `(room: string \| null) => void`                   | -       | A room was opened or left                                         |
| `view`          | `"flat" \| "3d" \| Signal \| () => …`              | -       | From above or standing. A signal is written too                   |
| `defaultView`   | `"flat" \| "3d"`                                   | `"3d"`  | The first view, when nobody holds it                              |
| `onViewChange`  | `(view: "flat" \| "3d") => void`                   | -       | The view was changed                                              |
| `floor`         | `string \| Signal \| () => string`                 | -       | Id of the floor of a house. A signal is written too               |
| `defaultFloor`  | `string`                                           | lowest  | The first floor, when nobody holds it                             |
| `onFloorChange` | `(floor: string) => void`                          | -       | Another floor was chosen                                          |
| `isWhole`       | `boolean \| Signal \| () => boolean`               | -       | All floors, slid apart. A signal is written too                   |
| `defaultWhole`  | `boolean`                                          | `false` | Starts with all floors, when nobody holds it                      |
| `onWholeChange` | `(isWhole: boolean) => void`                       | -       | All floors, or one again                                          |
| `layers`        | `HomePlanLayer[]`                                  | -       | Drawings of your own                                              |
| `isZoomable`    | `boolean`                                          | house   | Two fingers, a trackpad, two taps, + and - bring it closer        |
| `colors`        | `{ card?, floor?, walls?, furniture?, light? }`    | theme   | Your colors, in any form CSS knows                                |
| `daylight`      | `number`                                           | `1`     | How much sun comes through the windows, 0 to 1                    |
| `roomText`      | `(room: HomeRoom) => string \| undefined`          | -       | Under the name of a room: a temperature                           |
| `floorText`     | `(floor?: HomeFloor) => string \| undefined`       | lights  | Under the name of a floor, or of the whole house                  |
| `onDevicePress` | `(id: string, device: HomeDevice) => void`         | -       | Makes the devices of the open room buttons                        |
| `deviceText`    | `(device, state) => string`                        | -       | What a screen reader hears after the name of a device             |
| `hasControls`   | `boolean`                                          | `true`  | Flat / 3D and the button that turns, without children             |
| `formatPercent` | `(share: number) => string`                        | locale  | How a share is written: "80%"                                     |
| `formatZoom`    | `(scale: number) => string`                        | "2.6×"  | How a zoom is written                                             |
| `labels`        | `Partial<HomePlanLabels>`                          | English | Words in another language                                         |
| `children`      | `Content \| (state: HomePlanState) => Content`     | parts   | What lies over the picture                                        |

The value of a lamp is a `LightValue`, a number from 0 to 1 or a boolean. A blind is a number: 0 is closed. A door is a boolean: `true` is open.

### Parts

Every part takes `class`, `style`, `ref`, attributes and handlers of its element.

| Part         | Own props                                                        | Its function child gets                            |
| ------------ | ---------------------------------------------------------------- | -------------------------------------------------- |
| `Rooms`      | -                                                                | `() => HomeRoom`, once for each                    |
| `Room`       | `room`                                                           | no children                                        |
| `RoomTag`    | `room`                                                           | `HomePlanRoomState`                                |
| `Devices`    | -                                                                | `() => HomeDevice`, once for each of the open room |
| `Device`     | `device`                                                         | `HomePlanDeviceState`                              |
| `Marker`     | `at`, `height` above the floor                                   | `{ isShown() }`                                    |
| `Overlay`    | -                                                                | `HomePlanState`                                    |
| `BackButton` | -                                                                | `HomePlanState`                                    |
| `Controls`   | -                                                                | `HomePlanState`                                    |
| `TurnButton` | `by`, degrees of a press, `-90`                                  | `HomePlanState`                                    |
| `ViewSwitch` | those of [Segment](/components/segment/); items `"flat"`, `"3d"` | no function                                        |

Of a house, of layers and of zoom:

| Part           | Own props                                             | Its function child gets                          |
| -------------- | ----------------------------------------------------- | ------------------------------------------------ |
| `Title`        | -                                                     | `HomePlanState`                                  |
| `FloorRail`    | -                                                     | `HomePlanState`                                  |
| `FloorPicker`  | -                                                     | `() => HomeFloor`, once for each, highest first  |
| `FloorButton`  | `floor`, `isLit`                                      | `HomePlanFloorState`                             |
| `WholeButton`  | -                                                     | `HomePlanState`                                  |
| `Floors`       | -                                                     | `() => HomeFloor`, once for each                 |
| `Floor`        | `floor`                                               | no children, cut to the shape of its floor       |
| `FloorTag`     | `floor`                                               | `HomePlanFloorState`                             |
| `Stairs`       | -                                                     | the ids of two rooms, `from` and `to`            |
| `StairsButton` | `from`, the room it is shown in; `to`, where it leads | `{ floor(), isUp() }`                            |
| `Layers`       | -                                                     | no children: the buttons and pins of your layers |
| `ZoomControls` | -                                                     | `HomePlanState`                                  |

### HomePlanState and useHomePlan()

The hook works in any component inside of a `HomePlan`.

| Member                                    | What it is                                                            |
| ----------------------------------------- | --------------------------------------------------------------------- |
| `plan()`, `states()`                      | What the root was given                                               |
| `room()`                                  | The open `HomeRoom`, or `undefined`                                   |
| `openRoom(id \| null)`                    | Goes into a room or back to the whole home                            |
| `view()`, `setView(view)`                 | `"flat"` or `"3d"`                                                    |
| `turnBy(degrees)`                         | Turns the standing home                                               |
| `textOf(device)`                          | "80%", "Closed", "No answer"                                          |
| `floors()`, `floor()`                     | All floors, and the one that is looked at                             |
| `showFloor(id)`                           | Goes to a floor and leaves an open room                               |
| `isWhole()`, `showWhole(isWhole)`         | All floors, slid apart                                                |
| `lights(id?)`, `unanswered(id?)`          | Lamps that are on and devices without an answer, of a floor or of all |
| `floorTextOf(id?)`                        | "3 lights on", or what `floorText` says                               |
| `zoom()`, `zoomBy(factor)`, `resetZoom()` | How close it is, 1 for the whole picture                              |
| `redraw()`                                | Draws your layers again                                               |

### HomePlanRoomState

| Member                 | What it is                         |
| ---------------------- | ---------------------------------- |
| `room()`, `text()`     | The room and what `roomText` says  |
| `isOpen()`, `isAway()` | It is open, or another one is      |
| `devices()`            | The devices in it                  |
| `open()`               | Goes into it                       |
| `defaultChildren()`    | Its name and text, as we draw them |

### HomePlanFloorState

| Member                     | What it is                                        |
| -------------------------- | ------------------------------------------------- |
| `floor()`, `isCurrent()`   | The floor, and whether it is the one looked at    |
| `lights()`, `unanswered()` | Its lamps that are on, its devices with no answer |
| `text()`                   | "3 lights on", or what `floorText` says           |
| `show()`                   | Goes there                                        |
| `defaultChildren()`        | What we draw                                      |

### HomePlanDeviceState

| Member                | What it is                            |
| --------------------- | ------------------------------------- |
| `device()`, `state()` | The device, and what is true or asked |
| `level()`             | How bright or how far open, 0 to 1    |
| `text()`              | "80%", "Closed", "No answer"          |
| `press()`             | Calls `onDevicePress`                 |

### Labels

| Label               | Default                                 |
| ------------------- | --------------------------------------- |
| `home`              | Home                                    |
| `back`              | Whole home                              |
| `turn`              | Turn the home                           |
| `view`              | View                                    |
| `flat`              | Flat                                    |
| `standing`          | 3D                                      |
| `off`               | Off                                     |
| `open`              | Open                                    |
| `closed`            | Closed                                  |
| `unanswered`        | No answer                               |
| `backToFloor`       | Back to the floor                       |
| `floor`             | Floor                                   |
| `whole`             | Whole house                             |
| `lights`            | `(count) =>` "3 lights on"              |
| `unansweredDevices` | `(count) =>` "No answer from 2 devices" |
| `zoom`              | Zoom                                    |
| `closer`            | Closer                                  |
| `farther`           | Farther                                 |
| `resetZoom`         | Show everything                         |

## Accessibility

- Rooms and devices are buttons with names: "Kitchen, 22.0°", "Ceiling, 60%", "Blind, No answer". The picture is hidden from screen readers.
- + and - bring it closer and farther, 0 shows all of it. Escape first ends the zoom, then leaves the room; the focus goes back to its button.
- `deviceText` changes what is heard after the name of a device: "Locked" for a door. `formatPercent` writes the share of a lamp or a blind your way.
- A `RoomTag` is hidden from screen readers, its button has the name. Name what stands in a `Marker` yourself.
- Everything a finger does has a button: turning, both views, the way back. On a room, the left and right arrow keys turn the home.
- The floors are a radio group: up and down go one floor, Home and End to the lowest and the highest. Page Up and Page Down work anywhere in the house. A name says what the dot says: "Upstairs, 1 light on".
- On a room, `+` and `-` bring the picture closer and farther, `0` shows everything.
- Things with `onPress` are buttons with their `label` as name. A drawing without one is only seen: say what matters in words too.
- With reduced motion views, rooms and floors change at once, and a flick does not turn on. `frame` of a layer gets one long step.

## Related Components

- [SceneButton](/components/scene-button/): Lamps, blinds and doors together.
- [LightPad](/components/light-pad/): The light of one lamp.
- [CellSwitch](/components/cell-switch/): Devices as a list.
