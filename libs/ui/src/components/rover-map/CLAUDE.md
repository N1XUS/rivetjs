# libs/ui/src/components/rover-map

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/rover-map`: robots that clean a home or mow its garden, on one map. Map = `../home-plan/home-map.tsx` + `@rivetjs/cdk/home-plan`, robots = `@rivetjs/cdk/rover-map`. Spec `docs/design/specs/2026-12-24-home-devices-design.md`.

## Files

| File                        | What                                                         |
| --------------------------- | ------------------------------------------------------------ |
| `root.tsx`, `root-props.ts` | `RoverMap`: puts everything together. Start here             |
| `fleet.ts`                  | the robots, and the one that is looked at                    |
| `plan-parts.ts`             | rooms and zones of the plan by id, and which a robot does    |
| `orders.ts`                 | a press on a room or a button → callbacks, and their answers |
| `sentence.ts`, `labels.ts`  | what the robot does, in words; our English words             |
| `context.ts`                | what the root shares, `useRoverMap`                          |
| `robots.tsx`                | Robots, Robot                                                |
| `map.tsx`                   | Map                                                          |
| `map-behavior.ts`           | the canvas of the cdk on the map, attached once it is seen   |
| `first-picture.tsx`         | the robots as SVG, for the page of the server                |
| `rooms.tsx`                 | Rooms, Room, RoomTag, RoomNumber                             |
| `marker.tsx`                | Marker: something of the app at a place of the plan          |
| `line.tsx`, `buttons.tsx`   | Line; Actions, StartButton, DockButton                       |

## Markup

```
RoverMap         div[role=group]          data-state = state of the robot that is looked at
  Robots         Segment > Robot          only with several robots
  Map            div                      picture, two canvases, then:
    Room         button[data-home-map-part]   data-away: this robot does not do it
      RoomTag    span[data-rover-tag] > RoomNumber
    Marker       div[data-home-map-marker]
  Line           div                      data-bad
  span[role=status]
  Actions        div > StartButton, DockButton
```

## Invariants

- Parts take a robot or a room, never a number in a list, and hold nothing themselves: robots may come, go and change names.
- A robot answers late or not at all: callbacks may return a promise.
- Same robot object = same report for the scene (WeakMap in `map-behavior.ts`).
- `places` keeps its object while its content is the same: robots report all the time.
- First picture and canvas draw the same: change `first-picture.tsx` with `libs/cdk/rover-map/draw-*.ts`.
- A press on the ground clicks the button of the room: what is off there is off here.

## Tests

- `libs/ui/tests/rover-map*.test.tsx`; cdk `libs/cdk/tests/rover-map*.test.ts*`; ui-docs examples `rover-map-*`.
