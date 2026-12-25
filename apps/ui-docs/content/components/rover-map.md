---
title: RoverMap
description: "Robots that clean a home or mow its garden: rooms in the order you press them, the robot and its track on one map."
template: reference
status: experimental
related: [components/home-plan, components/watering-zones, components/device-tile, components/segment]
---

Use it for a robot vacuum or a mower. The rooms are pressed in the order they are wanted, and the robot is where it says it is. For a robot without a map, use a [DeviceTile](/components/device-tile/).

## Usage

::example{id=rover-map-rooms}

## Anatomy

```tsx
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { signal, untrack } from "@rivetjs/reactivity";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

const PLAN: HomePlanShape = {
  rooms: [
    { id: "room", name: "Room", box: [0, 0, 150, 110] },
    { id: "kitchen", name: "Kitchen", box: [150, 0, 260, 110] },
  ],
  walls: [
    [0, 0, 260, 0],
    [0, 110, 260, 110],
    [0, 0, 0, 110],
    [260, 0, 260, 110],
    [150, 0, 150, 30],
    [150, 70, 150, 110],
  ],
  lamps: [],
};

export default () => {
  const robot = signal<RoverRobot>({ id: "vacuum", name: "Vacuum", state: "idle", dock: [75, 92], order: [] });
  return (
    <RoverMap
      aria-label="Vacuum"
      plan={PLAN}
      robots={[robot()]}
      onOrderChange={(_, order) => {
        robot.set({ ...untrack(robot), order });
      }}
      onStart={() => fetch("/api/vacuum/start", { method: "POST" })}
    />
  );
};
```

## Examples

### Vacuum and mower

With more than one robot there is a switch between them. A robot with `place: "garden"` works outside: the camera goes there, and the zones of the garden can be pressed.

::example{id=rover-map-garden}

### Your colors and words

This robot is switched off. Start is pale until that is known, then red.

::example{id=rover-map-words}

### With watering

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

For an estimate or a demo, `roverPath` and `roverAt` of [`@rivetjs/cdk/rover-map`](https://cdk.rivetjs.severyn.pro/foundations/rover-map/) work out a way through the doors.

## Decisions

- The number in a name is its place in the order. Press again to take it out; the others move up.
- While it drives, rooms are locked: the name shakes, and nothing changes. Send it back to choose again.
- After it is done, the next press begins a new order.
- Pale is asked, full is done. Red is a robot that is caught or does not answer, together with words.
- The robot is never hidden behind a name.

## With other components

- [HomePlan](/components/home-plan/): The same plan, with the light of the lamps.
- [WateringZones](/components/watering-zones/): The same garden. Keep the mower at its dock while water runs.

## Styling Reference

### CSS Classes

- `.rover-map` - The component.
- `.rover-map__robots` - The switch between robots, a [Segment](/components/segment/).
- `.rover-map__map` - The box of the map.
- `.rover-map__name`, `.rover-map__number` - Name of a room and its place in the order.
- `.rover-map__line` - The sentence.
- `.rover-map__actions`, `.rover-map__go`, `.rover-map__icons`, `.rover-map__home` - The buttons.
- `.rover-map__pick`, `.rover-map__track`, `.rover-map__dock`, `.rover-map__robot`, `.rover-map__shade`, `.rover-map__rim`, `.rover-map__body`, `.rover-map__eye` - The first picture, from the server. After that a canvas draws the same.
- `.home-map`, `.home-map__part`, `.home-map__part-name` - The map and its buttons.

### CSS Variables

- `--home-plan-accent` - The robot, its track in a home and what was chosen.
- `--home-plan-lost` - A robot that is caught.
- `--home-plan-card`, `--home-plan-floor`, `--home-plan-walls`, `--home-plan-furniture`, `--home-plan-grass`, `--home-plan-leaf`, `--home-plan-soil`, `--home-plan-water` - Home and garden, as in HomePlan.

### Data Attributes

- `[data-state]` - State of the robot on the component; `asked` or `unanswered` on a button.
- `[data-bad]` - The sentence says what went wrong.
- `[data-away]` - A room of the other place.
- `[data-live]` - On the map once the canvas is there.
- `[data-slot]`: `rover-map`.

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
| `labels`                       | `Partial<RoverMapLabels>` | English          | Words in another language                                                                        |

## Accessibility

- Rooms are toggle buttons. Their name says their place: "Kitchen, number 2".
- While the robot drives they stay in the tab order with `aria-disabled`.
- The sentence is spoken when the robot is caught, when it is done and when it does not answer.
- The picture is hidden from screen readers; the sentence says where the robot is.
- With reduced motion the robot is at its new place at once, and nothing shakes.

## Related Components

- [WateringZones](/components/watering-zones/): Water for the garden.
- [HomePlan](/components/home-plan/): Lamps, blinds and doors of the home.
