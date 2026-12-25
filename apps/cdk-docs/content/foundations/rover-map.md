---
title: Rover map
description: "Robots on the map of a home: a way through doors and up and down the rooms as pure functions, and a robot that glides between reports."
template: guide
status: experimental
related: [foundations/home-plan, foundations/watering, foundations/device]
---

Pure functions for the way of a robot, and a scene that draws robots into the map of [`home-plan`](/foundations/home-plan/#a-map-of-home-and-garden). For a finished one, use [`RoverMap`](https://ui.rivetjs.severyn.pro/components/rover-map/) from `@rivetjs/ui`.

## A way

```ts check
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { roverArea, roverAt, roverPath } from "@rivetjs/cdk/rover-map";

const plan: HomePlanShape = {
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
const dock = [75, 92] as const;

const path = roverPath(plan, { order: ["kitchen"], from: dock, to: dock });
export const minutes = path.length / 170;
export const area = roverArea(plan, "home", ["kitchen"]);

// Where it is after 200 units, and what it has driven until then.
export const { at, part, track } = roverAt(path, 200);
```

- `roverPath` goes through the gaps in the walls, or around the house with `place: "garden"`, then up and down in lanes. `lane` is the space between two of them, `clearance` the space to a wall.
- A point is `[x, y, isWorking?, part?]`: whether it worked on the way there, and in which room.
- `length` and `roverArea` are in units of the plan. How many of them are a minute or a square meter is yours.
- A real robot reports its own track. These functions are for an estimate, a demo or a test.

## A scene

```ts check
import { attachHomeMap, type HomePlanShape } from "@rivetjs/cdk/home-plan";
import { createRoverScene, type RoverState } from "@rivetjs/cdk/rover-map";

export function attach(root: HTMLElement, plan: HomePlanShape, robots: () => readonly RoverState[]) {
  const scene = createRoverScene(plan, robots);
  // Call `update()` of it after every report.
  return attachHomeMap(root, { plan, step: scene.step, under: scene.under, over: scene.over });
}
```

- A state is `{ id, dock, place?, at?, track?, order?, isCaught? }`. Give a new object with every report; the same object means nothing new.
- The robot drives along its `track` at an even speed and arrives when the next report is due. It needs frames only until it is there.
- When the new track goes on where the old one ended, the robot goes on from where it is drawn. Any other track is a new one, and the robot goes straight to its place.
- `order` tints the rooms of a home and outlines the zones of a garden.
- `isCaught` makes the robot red, and it shakes once.
- With a second canvas `[data-home-map-top]` above your buttons, robots are drawn over the names.

## Accessibility

- The canvas says nothing to a screen reader. Write in words where the robot is and what it needs.
- With reduced motion it is at its new place at once and does not shake.
