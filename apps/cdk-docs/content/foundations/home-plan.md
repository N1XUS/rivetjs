---
title: Home plan
description: "A plan of a home on a canvas, with the light its lamps give. Turns by finger, goes into rooms."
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
      const now = { states: props.states, room: room() };
      latest = now;
      untrack(() => {
        home ??= attachHomePlan(root()!, {
          plan: props.plan,
          is3d: true,
          get states() {
            return latest.states;
          },
          get room() {
            return latest.room;
          },
        });
        home.update();
      });
    },
    { when: "visible" },
  );
  let latest: { states: HomePlanStates; room: string | null };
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

| Part                        | What happens to it                                               |
| --------------------------- | ---------------------------------------------------------------- |
| `[data-home-plan-canvas]`   | The picture.                                                     |
| `[data-home-plan-room]`     | A button that is kept over its room. The value is the id.        |
| `[data-home-plan-tag]`      | A name that stays with its room.                                 |
| `[data-home-plan-device]`   | A button that stays on its device.                               |
| `[data-home-plan-controls]` | A finger that starts here does not turn the home.                |

## Options

| Option               | Default | Behavior                                                                             |
| -------------------- | ------- | ------------------------------------------------------------------------------------ |
| `plan`               | -       | Read once. Another home needs another `attachHomePlan`.                              |
| `states`             | -       | What is true, asked and unanswered, by the id of the device. See [Device](/foundations/device/). |
| `room`               | `null`  | The open room.                                                                       |
| `is3d`               | `false` | Standing instead of flat.                                                            |
| `daylight`           | `1`     | How much sun comes through the windows, 0 to 1.                                      |
| `top`                | `0`     | Pixels at the top that the flat plan leaves free.                                    |
| `turn`               | `-26`   | Where the home is turned to at the beginning, in degrees.                            |
| `standDelay`         | `700`   | It stands up this long after it has come into view, in milliseconds.                 |
| `onTurnEnd(degrees)` | -       | It came to rest after it was turned.                                                 |

The controller has `update()` to read all options again and move there, `turnBy(degrees)` and `destroy()`.

## Colors

`--home-plan-card`, `--home-plan-floor`, `--home-plan-walls`, `--home-plan-furniture` and `--home-plan-light` on the root. Everything else is worked out from them, also when they change. `homePaint(card, colors)` does the same on the server.

## How it draws

- Light goes from a lamp to every end of a wall and stops at the nearest one. Lamps have a size, so edges are soft. The shapes are worked out once.
- Turning, standing up, going into a room, lamps and blinds are springs that can be turned around halfway. One frame loop reads them all.
- With nothing on its way there are no frames. The same goes for a plan off screen or in a hidden tab.

For a first picture without code, `homeView`, `lightShape`, `sunShape` and `lampPoints` give the numbers for an SVG with the same places.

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
- With a second canvas `[data-home-map-top]` above the buttons, `over` draws there, so that names hide nothing. Robots for it are in [`rover-map`](/foundations/rover-map/), water is in [`watering`](/foundations/watering/#water-on-a-map).
- Colors: `--home-plan-grass`, `--home-plan-leaf`, `--home-plan-soil`, `--home-plan-water` and `--home-plan-accent`, next to those of the home.

## Accessibility

- The canvas is only a picture. Rooms and devices have to be real buttons with names and states.
- Give turning and leaving a room a button too. Left and right arrow keys on a room turn the home.
- With reduced motion views and rooms change at once.
