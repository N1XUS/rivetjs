# HomePlan: floors, own drawings, zoom

- Extends `2026-12-24-home-components-design.md`. Mocks: `.artifacts/ui-components/{floors,heating}` (look and motion approved 2026-12-25).
- A plain plan (`rooms`, `walls`, …) keeps markup, look and behaviour. The engine (`@rivetjs/cdk/home-plan/house`) is loaded only for a house, for `layers` or for `isZoomable`; the parts of ui are static, a part loaded later could not stand in the first picture.

## Data

```ts
interface HomeFloor extends HomePlanShape { id: string; name: string; short?: string } // short: on its button, default first letter of the name
interface HomeStairs { box: Box; from: string; rooms: readonly [lower: string, upper: string]; to?: "top" | "right" | "bottom" | "left" }
interface HomeHouse { floors: readonly HomeFloor[]; stairs?: readonly HomeStairs[] } // lowest first, same units on all floors
plan: HomePlanShape | HomeHouse
```

- Ids of rooms and devices are unique in the whole house. The steps are drawn from `stairs`, no furniture for them.
- State: `floor` / `defaultFloor` / `onFloorChange` (id), `isWhole` / `defaultWhole` / `onWholeChange`, `layers`, `isZoomable` (default: only for a house).
- A room of another floor given as `room` brings its floor.

## Own drawings

```ts
interface HomeLayer {
  floor?(brush: HomeLayerBrush, floor: HomeLevel): void; // on the floor, cut to the rooms, below walls and furniture
  things?: readonly HomeThing[];                         // stand in the house, sorted with walls and furniture
  frame?(seconds: number): boolean;                      // before a picture; true: more to come
  isShown?(): boolean;                                   // comes and goes over brush.share, 0 to 1
  isAlone?: boolean;                                     // furniture sinks, lamps and sun step back by the same share
  pins?: readonly HomePlanPin[];                             // ui: markup of the app at a point
}
interface HomeThing { box: Box; height?: number; room?: string; floor?: string; draw(brush): void; label?: string | (() => string); onPress?(press: { room: string | null; openRoom(id: string | null): void }): void }
interface HomePlanPin { at: Point; height?: number; floor?: string; text?: string | (() => string); children?: () => Content } // text: on a small plate
```

- Brush: `pen`, `scale`, `up`, `storey`, `isDark`, `isActive`, `share`, `at()`, `line()`, `face()`, `box()`. Any CSS colour, `var(--accent)` too.
- ui: signals read in `floor`, `draw`, `isShown`, `label` draw again by themselves. Without signals: `redraw()` of the state object.
- Motion of a layer is not motion of the camera: rooms and things stay pressable while water flows.
- Reduced motion: `frame` gets one long step, then nothing until something changes.

## Uses sheet

| # | Use | How |
| --- | --- | --- |
| 1 | plain | `<HomePlan plan={HOUSE} states={states()} />` |
| 2 | other order, one part left out, own element between | children: `<HomePlan.Rooms /><HomePlan.Stairs /><MyBadge /><HomePlan.FloorRail />` |
| 3 | one region redrawn | `<HomePlan.Title>{(home) => <b>{home.floor()?.name}</b>}</HomePlan.Title>` |
| 4 | one floor button drawn differently | `<HomePlan.FloorPicker>{(floor) => <HomePlan.FloorButton floor={floor()}>{(state) => …state.lights()…}</HomePlan.FloorButton>}</HomePlan.FloorPicker>` |
| 5 | words, icon, numbers | `labels={{ whole, lights: (n) => … }}`, `<HomePlan.WholeButton><Icon …/></HomePlan.WholeButton>`, `formatZoom` |
| 6 | own element in place of ours | own button that calls `home.showFloor(id)`; `HomePlan.FloorButton` is a native radio button, no router link makes sense |
| 7 | state outside and deep inside | `onFloorChange`, a signal as `floor`, `useHomePlan()` |
| 8 | app's button runs an action | `showFloor`, `showWhole`, `openRoom`, `zoomBy`, `resetZoom`, `turnBy`, `redraw` of the same object |
| 9 | class and style while it moves | every part takes `class` / `style`; cdk writes `transform`, `opacity`, `visibility`, `clip-path` on wrappers, `--floor` / `--apart` on the rail |

## Who writes the DOM

| Element | Text by | Attributes and style by | App's content in it | Missing |
| --- | --- | --- | --- | --- |
| title, note | ui (`TextSwap`) | ui | stays | nothing |
| room, thing, whole floor (buttons) | ui (name) | ui `hidden`, cdk `clip-path` | no content: a shape | no press there |
| room tag, floor tag, pin | app / ui | cdk `transform`, `opacity`, `visibility` | stays | nothing |
| stairs button | ui | cdk the same | stays | rail and keys |
| rail | ui | cdk `--floor`, `--apart`, `data-dragging`; ui `aria-checked`, `data-lit` | stays | keys PageUp / PageDown |
| zoom pill | ui (number) | ui `data-shown` | stays | keys, fingers |

## Change table

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Floor up, standing | house, turn, scale | front walls rise, ceiling closes over the old floor | next floor comes down and lands | walls 0–60 % of the way, landing last, ~420 | same spring, turns back |
| Floor down, standing | same | upper floor lifts off, thinner on its way | ceiling opens, front walls sink | lift, then open | same |
| Floor up / down, flat | outline | lower one steps back 5 % and stays at 16 % | upper one from 112 % | together, ~300 | same |
| Whole house on / off | turn | open room closes | floors slide apart / together, ceilings open, names after 45 % | floors, then names | same |
| Floor pressed in the whole house | that floor | ones above lift off | ones below close under it | together | same |
| Room → stairs → next floor | place on the screen | old room closes under the ceiling | next floor lands with its room open | one move | same |
| Rail pulled | – | – | house follows 1:1, 16 % resistance past the ends | at once | lift: nearest floor with the speed of the release |
| Title, note | shared letters | other letters | other letters | ≤ 300 | `swapText` |
| Number of lights | words | old digit | new digit | with the lamp | same |
| Lamp on another floor | – | dot on its button shrinks | dot grows, windows below light up | with the lamp | same |
| Layer comes / goes | house, camera | furniture sinks, light 6 % (`isAlone`) | `share` 0 → 1 | spring 58 / 15, ~500 | same spring |
| Thing under pointer / focus | – | – | top lighter | at once | – |
| Pinch, wheel, keys, double tap | point under the fingers | – | pill with the size | fingers 1:1, keys spring 210 / 27 | caught in flight |
| Past 1× and 6× | – | – | resists 35 % / 80 % | springs back | same |
| Zoomed, other floor | zoom | – | – | with the floor | same |
| Zoomed, room opened or left | – | zoom back to 1× | – | with the camera | same |
| At rest | one floor, lit windows below | – | – | 0 frames | – |
| First picture | flat, shown floor over the pale one below, from the server | – | stands up 700 ms after it was seen | no entrance | – |
| Reduced motion | – | – | everything at once | – | – |

## Decisions

- Double tap zooms where there is no button: in an open room, beside the house. On a room the first tap opens it (already closer); waiting for a second one would delay every room by 320 ms.
- Pinching an open room smaller leaves it.
- Escape: zoom first, then the room. One finger pans only once it is zoomed; before that the page scrolls.
- Lights on the canvas come with the canvas; layers are not in the first picture of the server, their pins are.
