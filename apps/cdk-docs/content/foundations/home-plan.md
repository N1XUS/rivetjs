---
title: Home plan
description: "A plan of a home on a canvas, with the light its lamps give. Turns by finger, goes into rooms and floors, takes your own drawings."
template: guide
status: experimental
related: [foundations/device, foundations/light-tone, foundations/gestures, foundations/effects]
---

`attachHomePlan` draws a home from plain data and moves it. Buttons, names and states are your markup. For a styled one with a first picture from the server, use [`HomePlan`](https://ui.rivetjs.severyn.pro/components/home-plan/) from `@rivetjs/ui`.

## The plan

Units are your own, for example 1 = 3 cm. x grows to the right, y towards the viewer. Boxes are left, top, right, bottom.

```ts
import type { HomePlanShape } from "@rivetjs/cdk/home-plan";

export const plan: HomePlanShape = {
  rooms: [
    { id: "living", name: "Living room", box: [0, 0, 180, 120] },
    { id: "kitchen", name: "Kitchen", box: [180, 0, 280, 120], labelAt: [192, 90] },
  ],
  walls: [
    [0, 0, 280, 0],
    [280, 0, 280, 120],
    [0, 120, 280, 120],
    [0, 0, 0, 120],
    [180, 0, 180, 40],
    [180, 80, 180, 120],
  ],
  blinds: [{ id: "blind", name: "Blind", windows: [[40, 0, 100, 0]] }],
  doors: [{ id: "door", name: "Front door", line: [200, 120, 230, 120] }],
  lamps: [
    { id: "ceiling", name: "Ceiling", at: [90, 60], reach: 150 },
    { id: "pendant", name: "Pendant", at: [230, 60], reach: 110, kind: "pendant" },
  ],
  furniture: [{ box: [20, 80, 90, 108], height: 9 }],
};
```

- **Walls** are middle lines, straight along x or y. A gap between two walls is an open passage: people and light go through.
- **Windows and doors** lie on a wall that goes on behind them. `windows` lists windows without a blind.
- **Lamps** have a `reach`, how far their light goes, and a `kind`, how high they are: `"ceiling"`, `"pendant"`, `"floor"` or `"desk"`.
- **Furniture** is a box with a height. `isOnTop` is for what lies on another piece, such as a cushion: the flat plan leaves it out.
- **Rooms** are rectangles that end in the middle of their walls. The home itself may have any outline.

## Attach

```tsx check
import { attachHomePlan, homeDevices, type HomePlanController, type HomePlanShape, type HomePlanStates } from "@rivetjs/cdk/home-plan";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";

export function Plan(props: { plan: HomePlanShape; states: HomePlanStates; onPress: (id: string) => void }) {
  const root = ref<HTMLDivElement>();
  const room = signal<string | null>(null);
  let home: HomePlanController | undefined;
  clientEffect(
    () => {
      const now = { plan: props.plan, states: props.states, room: room() };
      latest = now;
      untrack(() => {
        home ??= attachHomePlan(root()!, {
          plan: now.plan,
          is3d: true,
          get states() {
            return latest.states;
          },
          get room() {
            return latest.room;
          },
        });
        home.setPlan(now.plan);
        home.update();
      });
    },
    { when: "visible" },
  );
  let latest: { plan: HomePlanShape; states: HomePlanStates; room: string | null };
  onCleanup(() => home?.destroy());
  return (
    <div ref={root} class="plan">
      <canvas data-home-plan-canvas="" aria-hidden="true" />
      {props.plan.rooms.map((one) => (
        <button type="button" data-home-plan-room={one.id} aria-label={one.name} hidden={room() !== null} onClick={() => room.set(one.id)} />
      ))}
      {homeDevices(props.plan).map((device) =>
        room() !== null && device.room === room() ? (
          <button type="button" data-home-plan-device={device.id} aria-label={device.name} onClick={() => props.onPress(device.id)} />
        ) : null,
      )}
    </div>
  );
}
```

```css
.plan {
  position: relative;
  height: 320px;
  background: var(--home-plan-card);
  /* Sideways turns the home, up and down is the page's. */
  touch-action: pan-y;
}
.plan canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.plan [data-home-plan-room],
.plan [data-home-plan-device] {
  position: absolute;
  top: 0;
  left: 0;
}
```

| Part                        | What happens to it                                                                                                           |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `[data-home-plan-canvas]`   | The picture.                                                                                                                 |
| `[data-home-plan-room]`     | A button that is kept over its room. The value is the id.                                                                    |
| `[data-home-plan-tag]`      | A name that stays with its room.                                                                                             |
| `[data-home-plan-device]`   | A button that stays on its device.                                                                                           |
| `[data-home-plan-marker]`   | Stays at a place: `data-at="120 80"` in units of the plan, `data-height` above the floor. Hidden while another room is open. |
| `[data-home-plan-controls]` | A finger that starts here does not turn the home.                                                                            |
| `[data-home-plan-overlay]`  | The same, and keys in it are not for the home either.                                                                        |

Parts may come and go: one that is added later is found and put in its place.

## Options

| Option               | Default | Behavior                                                                                         |
| -------------------- | ------- | ------------------------------------------------------------------------------------------------ |
| `plan`               | -       | The home at the beginning. `setPlan` shows another one.                                          |
| `states`             | -       | What is true, asked and unanswered, by the id of the device. See [Device](/foundations/device/). |
| `room`               | `null`  | The open room.                                                                                   |
| `is3d`               | `false` | Standing instead of flat.                                                                        |
| `daylight`           | `1`     | How much sun comes through the windows, 0 to 1.                                                  |
| `top`                | `0`     | Pixels at the top that the flat plan leaves free.                                                |
| `turn`               | `-26`   | Where the home is turned to at the beginning, in degrees.                                        |
| `standDelay`         | `700`   | It stands up this long after it has come into view, in milliseconds.                             |
| `onTurnEnd(degrees)` | -       | It came to rest after it was turned.                                                             |

The controller has `update()` to read all options again and move there, `setPlan(plan)`, `turnBy(degrees)` and `destroy()`.

`setPlan` keeps the turn, the view and the open room, and what lamps, blinds and doors with the same id show. An open room that the new plan does not have is left. The plan it has already changes nothing, so it can be called every time. Change a plan by giving a new object.

## Colors

`--home-plan-card`, `--home-plan-floor`, `--home-plan-walls`, `--home-plan-furniture` and `--home-plan-light` on the root. Everything else is worked out from them, also when they change. `homePaint(card, colors)` does the same on the server.

## How it draws

- Light goes from a lamp to every end of a wall and stops at the nearest one. Lamps have a size, so edges are soft. The shapes are worked out once.
- Turning, standing up, going into a room, lamps and blinds are springs that can be turned around halfway. One frame loop reads them all.
- With nothing on its way there are no frames. The same goes for a plan off screen or in a hidden tab.

For a first picture without code, `homeView`, `lightShape`, `sunShape` and `lampPoints` give the numbers for an SVG with the same places.

## Several floors

`attachHomeHouse` from `@rivetjs/cdk/home-plan/house` is the same thing for a house: floors that slide, all of them at once, stairs, zoom and drawings of your own. It is a module of its own, so a single plan does not load it.

```ts check
import type { HomeHouse } from "@rivetjs/cdk/home-plan";
import { attachHomeHouse } from "@rivetjs/cdk/home-plan/house";

const house: HomeHouse = {
  floors: [
    { id: "down", name: "Downstairs", rooms: [{ id: "living", name: "Living room", box: [0, 0, 160, 120] }], walls: [[0, 0, 160, 0]], lamps: [] },
    { id: "up", name: "Upstairs", rooms: [{ id: "bedroom", name: "Bedroom", box: [0, 0, 160, 120] }], walls: [[0, 0, 160, 0]], lamps: [] },
  ],
  stairs: [{ box: [130, 60, 150, 110], from: "down", rooms: ["living", "bedroom"] }],
};

export function attach(root: HTMLElement) {
  let floor = "down";
  const home = attachHomeHouse(root, {
    plan: house,
    states: {},
    is3d: true,
    isZoomable: true,
    get floor() {
      return floor;
    },
    onFloor(id) {
      floor = id;
      home.update();
    },
  });
  return home;
}
```

Options besides those above:

| Option                       | Behavior                                                                                  |
| ---------------------------- | ----------------------------------------------------------------------------------------- |
| `floor`                      | Id of the floor. The floor of an open room goes first.                                    |
| `isWhole`                    | All floors, slid apart.                                                                   |
| `layers`                     | Drawings of your own.                                                                     |
| `isZoomable`                 | Two fingers, a trackpad, two taps, `+`, `-` and `0` on a room.                            |
| `onFloor(id)`, `onWhole(is)` | Somebody chose a floor, or all. While the rail is pulled, once for each floor on the way. |
| `onRoom(id)`                 | The open room was left with two fingers, or by going to another floor.                    |
| `onZoom(scale)`              | How close it goes, 1 for the whole picture.                                               |
| `track(run)`                 | Runs a picture with layers: a place to notice which signals they read.                    |

The controller also has `wake()` to draw layers again, `zoomBy(factor)` and `resetZoom()`.

| Part                                                   | What happens to it                                                                                                |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `[data-home-plan-floor]`, `[data-home-plan-floor-tag]` | A button cut to the shape of its floor and its name, both only in the whole house. The value is the id.           |
| `[data-home-plan-stairs="living bedroom"]`             | Stays on the stairs of the open room, the first id.                                                               |
| `[data-home-plan-rail]`                                | Holds buttons with `[data-home-plan-pick]`, one for each floor. A finger pulls it 1:1.                            |
| `[data-home-plan-thing="0:2"]`                         | A button over the third thing of the first layer.                                                                 |
| `[data-home-plan-marker]`                              | Also takes `data-floor`, `data-layer`, with which it comes and goes, and `data-inside`: it never leaves the root. |

It writes `--floor` (a share between two floors while it moves) and `--apart` on the rail, and `data-zoomed` on the root while it is closer. Page Up and Page Down go one floor.

## Drawings of your own

A `HomeLayer` draws on the floor, or things that stand in the house. Places are units of the plan.

```ts check
import type { HomeLayer } from "@rivetjs/cdk/home-plan";

export const plant: HomeLayer = {
  floor(brush) {
    brush.line(
      [
        [20, 20],
        [80, 20],
      ],
      { color: "var(--accent)", width: 3 },
    );
  },
  things: [
    {
      box: [130, 104, 144, 118],
      draw(brush) {
        brush.box([130, 104, 144, 118], { height: 9, color: "#c9805a" });
      },
    },
  ],
};
```

- `box(box, { color, height, from? })` stands and is shaded, `face(points, color)` is a flat piece, `line(points, { color, width?, dash?, shift?, opacity? })` a line. A point is `[x, y]` or `[x, y, height]`. A color is any that CSS knows.
- `pen` is the 2D context for everything else. In `floor` its units are those of the plan; in a thing they are pixels, and `at(x, y, z)` gives the place.
- `scale` is pixels per unit, `up` how much of a height is seen (0 from above), `isDark` whether the floor is dark, `isActive` whether the pointer or the focus is on this thing.
- `isShown()` lets a layer come and go. It fades by itself; `share` is there for more, like pipes that grow.
- `frame(seconds)` runs before every picture. Return `true` while there is more to come: at `false` the plan rests with no frames.
- `isAlone` lets furniture sink and the lamps go down, so that the drawing can be read.
- With `onPress` and `label` a thing wants a button `[data-home-plan-thing]` in your markup.

## A map of home and garden

`garden` in the plan says what lies around the home. `attachHomePlan` leaves it out; `attachHomeMap` shows it, from one side and without lamps, for parts that show something in it: a robot, water.

```ts check
import { attachHomeMap, type HomePlanShape } from "@rivetjs/cdk/home-plan";

const plan: HomePlanShape = {
  rooms: [{ id: "cabin", name: "Cabin", box: [0, 0, 180, 120] }],
  walls: [
    [0, 0, 180, 0],
    [0, 120, 180, 120],
    [0, 0, 0, 120],
    [180, 0, 180, 120],
  ],
  lamps: [],
  garden: {
    lot: [-140, -60, 220, 220],
    zones: [
      { id: "lawn", name: "Lawn", box: [-128, 136, 208, 208] },
      { id: "berries", name: "Berries", box: [-128, -48, -16, 124], kind: "bed" },
    ],
    trees: [{ at: [180, 170], size: 24 }],
    well: [200, 0],
  },
};

export const attach = (root: HTMLElement) =>
  attachHomeMap(root, {
    plan,
    under(context, look) {
      context.fillStyle = `rgb(${look.accent.join(" ")})`;
      context.fillRect(-20, 160, 12, 12);
    },
    onPress: (zone) => console.log(zone),
  });
```

- `kind` of a zone is `"lawn"`, `"bed"` or `"trees"`. `heads` are its sprinklers; left out, `zoneHeads` finds good places.
- The root holds a `[data-home-map-canvas]` and buttons with `[data-home-map-part]`. Put them where `homeMapPoint(plan, place, aspect, x, y)` says; `homeMapShape` gives the shape of the box, so that everything fits.
- `place` is `"home"` or `"garden"`. After a change call `update()`: one camera goes there.
- `under` draws on the ground in units of the plan, below all that stands. `over` draws over everything in pixels, `look.at(x, y, z)` gives the place. `step(delta)` comes before every picture and returns `true` while something moves. `wake()` asks for a new picture.
- Something of yours at a place of the plan is a `[data-home-map-marker]` with `data-at="120 80"` and, above the ground, `data-height`. Put it where `homeMapPoint` says for the place that is shown now; while the camera moves it goes along.
- With a second canvas `[data-home-map-top]` above the buttons, `over` draws there, so that names hide nothing. Robots for it are in [`rover-map`](/foundations/rover-map/), water is in [`watering`](/foundations/watering/#water-on-a-map).
- Colors: `--home-plan-grass`, `--home-plan-leaf`, `--home-plan-soil`, `--home-plan-water` and `--home-plan-accent`, next to those of the home.

## Accessibility

- The canvas is only a picture. Rooms and devices have to be real buttons with names and states.
- Give turning and leaving a room a button too. Left and right arrow keys on a room turn the home.
- With reduced motion views, rooms and floors change at once.
