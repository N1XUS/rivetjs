---
title: RoverMap
description: "Robots that clean a home or mow its garden: rooms in the order you press them, the robot and its track on one map."
template: reference
status: experimental
related: [components/home-plan, components/watering-zones, components/device-tile, components/segment]
---

Use it for a robot vacuum or a mower. The rooms are pressed in the order they are wanted, and the robot is where it says it is. For a robot without a map, use a [DeviceTile](/components/device-tile/). The way of a robot and its drawing, for your own markup: [`@rivetjs/cdk/rover-map`](site:cdk/foundations/rover-map/).

## Usage

```tsx
import { RoverMap } from "@rivetjs/ui/rover-map";
```

::example{id=rover-map-basic}

## Anatomy

```tsx
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

export default (props: { plan: HomePlanShape; robots: readonly RoverRobot[] }) => (
  <RoverMap aria-label="Robots" plan={props.plan} robots={props.robots}>
    <RoverMap.Robots>{(robot) => <RoverMap.Robot robot={robot()} />}</RoverMap.Robots>
    <RoverMap.Map>
      <RoverMap.Rooms>
        {(part) => (
          <RoverMap.Room part={part()}>
            <RoverMap.RoomTag>
              {part().name}
              <RoverMap.RoomNumber />
            </RoverMap.RoomTag>
          </RoverMap.Room>
        )}
      </RoverMap.Rooms>
      <RoverMap.Marker at={[120, 80]}>Your own</RoverMap.Marker>
    </RoverMap.Map>
    <RoverMap.Line />
    <RoverMap.Actions>
      <RoverMap.StartButton />
      <RoverMap.DockButton />
    </RoverMap.Actions>
  </RoverMap>
);
```

Without children this is what it draws, without a `Marker`; `Robots` only when there are several. Robots may come, go and change; the `plan` is read once.

## Examples

### States

::example{id=rover-map-states}

### Controlled

::example{id=rover-map-controlled}

Without `robot` the component keeps it; `defaultRobot` is the first one shown.

### Your Colors and Words

This robot is switched off. Start is pale until that is known, then red.

::example{id=rover-map-words}

### Custom Room

::example{id=rover-map-custom-room}

A screen reader hears the name and the number from the button, not from what is drawn in it: say your part with `aria-description`.

### Custom Layout

::example{id=rover-map-custom-layout}

`HOME.rooms` in the order of the plan is one press of a button of yours: change the order of the robot, the map follows.

### A Cable on the Way

::example{id=rover-map-rooms}

### Vacuum and Mower

With more than one robot there is a switch between them. A robot with `place: "garden"` works outside: the camera goes there, and the zones of the garden can be pressed.

::example{id=rover-map-garden}

### With Watering

::example{id=home-garden}

## The robot

Your app says what a robot does, through `robots`. The component keeps no clock and makes nothing up.

| `state`  | What it means                                                      |
| -------- | ------------------------------------------------------------------ |
| `idle`   | At its dock. Rooms can be chosen                                   |
| `run`    | It works. `part` is the room it is in, `left` the minutes it needs |
| `pause`  | Somebody stopped it. `onStart` goes on                             |
| `caught` | It cannot go on by itself. `problem` says why                      |
| `back`   | On its way to the dock                                             |
| `done`   | All is done. `result` is `{ area?, minutes }`. Rooms can be chosen |

- `at` is where it is, in units of the plan. It glides from one report to the next, so one report in a second is enough.
- `track` is what it has driven, `at` last: `[x, y, isWorking?, part?]`. Where it worked the track is as wide as the robot, elsewhere it is thin. Add new points at the end and leave the old ones as they are.
- `left` is also the estimate before it starts. Without it only the rooms are counted.
- `parts` are the rooms it can do. Left out: all rooms, or all zones that are not a bed.

For an estimate or a demo, `roverPath` and `roverAt` of [`@rivetjs/cdk/rover-map`](site:cdk/foundations/rover-map/) work out a way through the doors.

## Customization

### Tailwind CSS

::example{id=rover-map-custom-styles}

### Global CSS

```css
@layer components {
  .rover-map__line {
    @apply text-center font-semibold;
  }

  .rover-map__go,
  .rover-map__home {
    border-radius: 12px;
  }
}
```

`colors` reach the drawing. The same as CSS variables, `--home-plan-floor` and so on, may also stand on a parent.

## Decisions

- The number in a name is its place in the order. Press again to take it out; the others move up.
- While it drives, rooms are locked: the name shakes, and nothing changes. Send it back to choose again.
- After it is done, the next press begins a new order.
- Pale is asked, full is done. Red is a robot that is caught or does not answer, together with words.
- The ground of a room is a larger button of its `Room`: a room without one, or one that is `disabled`, cannot be chosen by the ground either.
- `start()` and the other actions of `useRoverMap()` do nothing when the button for them is off.
- The robot is never hidden behind a name, nor behind a `Marker`.

## Styling Reference

### CSS Classes

- `.rover-map` - The component.
- `.rover-map__robots` - The switch between robots, a [Segment](/components/segment/).
- `.rover-map__map` - The box of the map.
- `.rover-map__name`, `.rover-map__number` - Name of a room and its place in the order.
- `.rover-map__line` - The sentence.
- `.rover-map__actions`, `.rover-map__go`, `.rover-map__icons`, `.rover-map__home` - The buttons.
- `.rover-map__pick`, `.rover-map__track`, `.rover-map__dock`, `.rover-map__robot`, `.rover-map__shade`, `.rover-map__rim`, `.rover-map__body`, `.rover-map__eye` - The first picture, from the server. After that a canvas draws the same.
- `.home-map`, `.home-map__part`, `.home-map__part-name`, `.home-map__marker` - The map, its buttons and things of yours on it.

### CSS Variables

- `--home-plan-accent` - The robot, its track in a home and what was chosen.
- `--home-plan-lost` - A robot that is caught.
- `--home-plan-card`, `--home-plan-floor`, `--home-plan-walls`, `--home-plan-furniture`, `--home-plan-grass`, `--home-plan-leaf`, `--home-plan-soil`, `--home-plan-water` - Home and garden, as in HomePlan.

### Data Attributes

- `[data-state]` - State of the robot on the component; `asked` or `unanswered` on a button.
- `[data-bad]` - The sentence says what went wrong.
- `[data-away]` - A room or a marker of the other place.
- `[data-icon="start" | "pause"]` - The two icons of the start button; `[data-turned]` around them while the robot works.
- `[data-live]` - On the map once the canvas is there.
- `[data-slot]`: `rover-map`, `rover-map-map`, `rover-map-room`, `rover-map-marker`, `rover-map-line`, `rover-map-actions`, `rover-map-start`, `rover-map-dock`.

## API Reference

See the [full module API](/api/rivetjs/ui/rover-map/) for every named export and prop type.

| Prop                           | Type                      | Default          | Description                                                                                      |
| ------------------------------ | ------------------------- | ---------------- | ------------------------------------------------------------------------------------------------ |
| `plan`                         | `HomePlanShape`           | -                | Rooms, walls and maybe a `garden`. Read once                                                     |
| `robots`                       | `RoverRobot[]`            | -                | `{ id, name, state, dock, order, place?, parts?, at?, track?, part?, left?, result?, problem? }` |
| `robot`, `defaultRobot`        | `string`                  | the first one    | The robot that is looked at                                                                      |
| `onRobotChange`                | `(robot) => void`         | -                | Another robot was chosen                                                                         |
| `onOrderChange`                | `(robot, order) => void`  | -                | Rooms were chosen or taken out                                                                   |
| `onStart`, `onPause`, `onDock` | `(robot) => unknown`      | -                | The button is pale until the promise is settled, and red when it fails                           |
| `colors`                       | `HomeMapColors`           | theme            | `accent`, `floor`, `walls`, `furniture`, `card`, `grass`, `leaf`, `soil`, `water`                |
| `locale`                       | `string`                  | nearest provider | Language of the minutes                                                                          |
| `labels`                       | `Partial<RoverMapLabels>` | English          | Every word, see below                                                                            |
| `children`                     | `Content \| (map) => …`   | all parts        | The layout. A function gets the state of `useRoverMap()`                                         |

The other props go to the root `div`.

### Parts

Each takes `class`, `style`, `ref` and the attributes of its element. A handler of yours runs before ours, and `event.preventDefault()` in it keeps ours from running.

| Part                   | `children`                                                                                            | Default                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------- |
| `RoverMap.Robots`      | `(robot) => Content`, one robot. A [Segment](/components/segment/), with its props                    | `Robot`                                 |
| `RoverMap.Robot`       | `Content`, or a function of `{ robot, isShown, look, defaultChildren }`. Needs `robot`                | Its name                                |
| `RoverMap.Map`         | What lies over the picture                                                                            | `Rooms`                                 |
| `RoverMap.Rooms`       | `(part) => Content`, one room or zone                                                                 | `Room`                                  |
| `RoverMap.Room`        | `Content`, or a function of the state below. Needs `part`. No controls in it: it is a button          | `RoomTag`                               |
| `RoverMap.RoomTag`     | `Content`                                                                                             | The name and `RoomNumber`               |
| `RoverMap.RoomNumber`  | `Content`                                                                                             | The place in the order                  |
| `RoverMap.Marker`      | Anything, or a function of `{ isShown }`. Needs `at`, `[x, y]` of the plan; `height` above the ground | -                                       |
| `RoverMap.Line`        | `Content`, or a function of the state of `useRoverMap()`                                              | What the robot does, in words           |
| `RoverMap.Actions`     | `Content`, or the same function                                                                       | `StartButton`, `DockButton`             |
| `RoverMap.StartButton` | `Content`, or a function of `{ text, isRunning, isAsked, press, defaultChildren }`                    | An icon and "Start", "Pause" or "Go on" |
| `RoverMap.DockButton`  | `Content`, or a function of `{ text, isAsked, press, defaultChildren }`                               | "Back to dock"                          |

| State of a room     | Type                  | Description                          |
| ------------------- | --------------------- | ------------------------------------ |
| `part()`            | `RoverMapPart`        | The room or the zone, from the plan  |
| `number()`          | `number \| undefined` | Its place in the order, from 1       |
| `isChosen()`        | `boolean`             | It is in the order                   |
| `isFree()`          | `boolean`             | The robot takes rooms now            |
| `toggle()`          |                       | Takes it into the order or out of it |
| `defaultChildren()` | `Content`             | What we draw                         |

### useRoverMap

For a component of yours inside.

| State or action                | Type                                        | Description                                |
| ------------------------------ | ------------------------------------------- | ------------------------------------------ |
| `robots()`, `robot()`          | `RoverRobot[]`, `RoverRobot \| undefined`   | All of them, and the one that is looked at |
| `look(id)`                     |                                             | Looks at another one                       |
| `order()`                      | `readonly string[]`                         | The rooms it was asked to do               |
| `choose(id)`                   |                                             | As a press on a room                       |
| `start()`, `pause()`, `dock()` |                                             | As a press on the buttons                  |
| `sentence()`                   | `string`                                    | What it does, in words                     |
| `asked()`                      | `"start" \| "pause" \| "dock" \| undefined` | What has no answer yet                     |
| `isUnanswered()`               | `boolean`                                   | The last one failed. `start()` asks again  |

### Labels

| Label                               | Default                                                      |
| ----------------------------------- | ------------------------------------------------------------ |
| `robots`                            | "Robot"                                                      |
| `choose(place)`                     | "Tap the rooms to clean", in a garden "Tap the lawns to mow" |
| `chosen(count, place, minutes)`     | "2 rooms, about 14 min"                                      |
| `working(part, left)`               | "Hall, 5 min left"                                           |
| `waiting(part)`                     | "Waits: Hall"                                                |
| `caught`, `caughtIn(problem, part)` | "Caught", "Caught on a cable: Hall"                          |
| `back`                              | "On its way back"                                            |
| `done(minutes, area)`               | "Done: 24 m² in 14 min"                                      |
| `unanswered`                        | "The robot did not answer"                                   |
| `start`, `pause`, `goOn`, `dock`    | "Start", "Pause", "Go on", "Back to dock"                    |
| `nth(part, n)`                      | "Kitchen, number 2"                                          |

## Accessibility

- Rooms are toggle buttons. Their name says their place: "Kitchen, number 2".
- While the robot drives they stay in the tab order with `aria-disabled`.
- The sentence is spoken when the robot is caught, when it is done and when it does not answer, also in a layout without `Line`.
- The picture is hidden from screen readers; the sentence says where the robot is.
- With reduced motion the robot is at its new place at once, and nothing shakes.

## Related Components

- [WateringZones](/components/watering-zones/): Water for the same garden. Keep the mower at its dock while it runs.
- [HomePlan](/components/home-plan/): The same plan, with its lamps, blinds and doors.
- [DeviceTile](/components/device-tile/): A robot without a map.
