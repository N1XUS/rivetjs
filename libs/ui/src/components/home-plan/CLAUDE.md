# libs/ui/src/components/home-plan

> **Keep this file current:** ALWAYS update this CLAUDE.md in the same change whenever code in this directory changes (APIs, layout, commands, invariants, gotchas).

`@rivetjs/ui/home-plan`: a home from above or standing up, with the light its lamps really give. Drawing, light and gestures = `@rivetjs/cdk/home-plan`; here: markup, words, who holds what. Specs `docs/design/specs/2026-12-24-home-components-design.md`, `docs/design/specs/2026-12-26-floors-design.md` (house, layers, zoom).

## Files

| File                                                                        | What                                                                                                                        |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `root.tsx`, `root-props.ts`, `root-style.ts`                                | `HomePlan`: puts everything together. Start here                                                                            |
| `where.ts`                                                                  | which room, floor, view, whole house: held by the app or by us                                                              |
| `moves.ts`                                                                  | what people can do: go to a room or a floor, slide the floors apart, with tick and focus                                    |
| `focus-moves.ts`                                                            | keeps the focus in the home when the pressed button goes                                                                    |
| `engine.ts`                                                                 | the canvas: which kind, when it is made, options it asks again for every picture                                            |
| `house-engine.ts`                                                           | cdk `/house` + another picture when a signal changes that a layer has read. `import()`ed                                    |
| `device-words.ts`, `labels.ts`                                              | devices in words and counts; our English words                                                                              |
| `context.ts`, `home-state.ts`                                               | what the root shares; `useHomePlan`                                                                                         |
| `parts.tsx`                                                                 | which parts there are when the app writes none; the line for screen readers                                                 |
| `rooms.tsx`, `devices.tsx`, `marker.tsx`, `controls.tsx`                    | Rooms, Room, RoomTag; Devices, Device; Marker, Overlay; BackButton, Controls, TurnButton, ViewSwitch                        |
| `title.tsx`, `floor-rail.tsx`, `floors.tsx`, `stairs.tsx`, `floor-state.ts` | parts of a house: Title; FloorRail, FloorPicker, FloorButton, WholeButton; Floors, Floor, FloorTag; Stairs, StairsButton    |
| `layers.tsx`, `layer-types.ts`                                              | buttons and pins of the app's drawings                                                                                      |
| `zoom-controls.tsx`                                                         | ZoomControls                                                                                                                |
| `slots.ts`                                                                  | classes                                                                                                                     |
| `picture/`                                                                  | the first picture, SVG from the server: one plan (`home-picture.tsx`), a house (`house-picture.tsx`), light, colors, shapes |
| `home-map.tsx`, `map/`                                                      | not a part of `HomePlan`: the map that `RoverMap` and `WateringZones` share, its first picture as SVG                       |

## Markup

```
div[role=group]                data-room, data-floors, data-large, data-whole, data-tone, data-floor-tone; gets --x --y --width --height, --bar
  svg[data-home-plan-picture]  first picture; one per seen floor of a house, data-place (below, apart)
  canvas[data-home-plan-canvas]
  Floors > Floor, FloorTag     house with two floors or more
  Rooms > Room, RoomTag        real buttons, cut to the shape of the room
  Stairs > StairsButton
  Layers                       button[data-home-plan-thing="layer:index"], pins (data-inside)
  Devices > Device             only with onDevicePress, in the open room
  Title                        house
  BackButton                   only in an open room
  span[role=status]
  Controls > TurnButton, ViewSwitch    the other way round in a house
  FloorRail > FloorPicker > FloorButton, WholeButton
  ZoomControls
```

## Invariants

- Parts take a room, a device or a place of the plan, never a number in a list, and hold nothing themselves. cdk moves their wrappers (`transform`, `clip-path`, `--floor`, `--apart`) and never touches what is inside.
- The page is complete before any code runs. The canvas takes over when the home comes into view (`data-live`).
- House, `layers` or zoom → large engine, loaded only then. A single plan never loads it; its markup stays as it was (test `home-house.server.test.tsx`).
- The effect of the root reads everything the picture depends on, also colors and `isShown` of layers, which the canvas reads itself.
- The canvas begins with the picture the server drew (`FirstPicture` in `engine.ts`: floor, whole, room), then goes to what is asked for by now: a press before it was there moves like any other. Names of floors wait for it unless that picture shows the whole house.
- `BAR` 56 px = room for the buttons at the top, same sum in the stylesheet (`--bar`, `--unit`).
- `kind` in `parts.tsx` is a `computed`: another plan of the same kind keeps its parts.
- `TextSwapRoot` gets its class as a literal: the build then leaves tailwind-merge (9 KB) out.
- An open room brings its floor; `keepFloor` stores it, so that leaving the room stays there.

## Tests

- `libs/ui/tests/{home-set,home-house}{,.server}.test.tsx`, `libs/ui/tests/house-engine.test.ts`; map: `libs/ui/tests/{rover-map,watering-zones}{,.server}.test.tsx`; production pages: ui-docs examples `home-plan-*`, `rover-map-*`, `watering-zones-*`.
