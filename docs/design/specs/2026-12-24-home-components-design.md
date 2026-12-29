# Smart home components (2026-12-24)

Status: mock approved 2026-12-24; slices 1 + 2 built (see "State"). Mock = reference for look, motion, numbers: `.artifacts/ui-components/home/page.src.html` + `page.js` (local, gitignored). Base rules: `2026-12-23-touch-components-design.md`, `2026-12-24-small-components-design.md`.

## Set

| Component | cdk | Slice |
| --- | --- | --- |
| `LightPad` | `light-tone` (+ `color-area` `axis`, `valueText`) | 1 |
| `SceneButton` | `device` (`createScenes`) | 1 |
| `HomePlan` | `home-plan` | 1 |
| `LightTile` = preset of `CellSlider` (`tap="toggle"`) | `slider/grab`, `slider` `valueLabel` | 2 |
| `ClimateDial` | `day-plan`, `radial-dial` | 2 |
| `BlindControl` | `blind-control` | 2 |
| `DoorLock` | `door-lock` | 2 |

## Device contract (all seven)

- Three facts, never mixed: `value` = true, `asked` = asked and not true yet, `isUnanswered` = last request got no answer.
- Faces (`deviceFace`): `asked` pale, `ok` full, `unanswered` red. A new request hides the old failure. Control stands on `asked ?? value`.
- No answer: control goes back to `value`, says why once (live region), offers "Try again" (`onRetry`).
- App talks to devices, library never. `createDevice({ value, send, timeout })` keeps the three facts for an app that has nothing of its own: one request at a time, newest wish wins, 10 s = no answer, late answer still counts, `report()` = switch on the wall.
- `createScenes({ key: { name, steps } }, { stagger: 95 })`: one device after another (all at once with reduced motion); a new start ends the running one; on = running, or home looks like it (device without answer does not count); `isChanged()` = was on, changed by hand; `retry()` asks only the failed ones.

## LightPad

- `value: { tone, brightness? }`; tone = `{ kind: "white", kelvin }`, `{ kind: "color", color }`, `{ kind: "gradient", colors: [a, b, c] }`, plain data. No `brightness` = no slider.
- Parts `Header` (`Title` `Label` `Status` `RetryButton`) `Modes` (`Mode`) `Field` `Presets` (`Preset`) `Brightness`; no children = all five; `useLightPad()`. Field, dots, colour planes = ours. `presets`, `kelvinRange` live. One `ColorArea` for all kinds: 3 colours, `soloIndex` 1 unless gradient. White = hue channel 0 to 360 on `axis="x"`; colours turned by 90°, so red is in the middle.
- White scale even in 1 / K; drops into a ready white within 0.018 of the scale (finger only); key 0.02, Shift 0.1.
- Dots 38 px / 27 px, line straight. Pale only when the answer takes > 250 ms. Kinds a lamp lacks: disabled, not hidden. Other kind starts from the present light (`toneAs`).
- Full colour drawn at depth 0.81 (`LIGHT_DEPTH`), value stays the full colour.

## SceneButton

- `scene`, or own `isOn` + `steps` + `onPress`. `.Group` = 3 columns, `.Status` = line for `createScenes`: counts, "is on", who did not answer + "Try again", "Changed by hand".
- Dot per device; live region says start, end, failure, not the count. On the accent colour a dot without answer stays empty (red not seen there).

## HomePlan

- Props: `plan` (plain data: rooms, walls, windows, blinds, doors, lamps, furniture), `states` per device (contract above), `room` / `onRoomChange`, `view` flat / 3d, `colors` { card, floor, walls, furniture, light }, `daylight`, `roomText`, `onDevicePress`, `deviceText`, `hasControls`, `formatPercent`. `plan` live: controller `setPlan`, turn / view / room stay by id.
- Parts (no children = ours): `Rooms` `Room` `RoomTag` `Devices` `Device` `Marker { at, height }` `Overlay` `BackButton` `Controls` `TurnButton` `ViewSwitch`; `useHomePlan()`.
- Canvas, no engine; server sends flat SVG + real buttons in place; canvas attaches when visible and starts with the same picture; 0 frames at rest, off screen, hidden tab. All other colours derived from five; light / dark follows the card, words on the floor follow the floor.
- Light: shape per lamp from rays to wall ends, several points per lamp = soft edges, cropped to its reach, computed once. Sun through windows, shorter the lower the blind.
- Turn: finger from the first pixel, momentum, button ± 90°, arrow keys ± 30°; vertical swipe scrolls. Escape = back, focus returns to the room button. Devices are buttons only in the open room.
- Asked: lamp pulses, blind / door gets a pulsing dot. No answer: red ring / red dot.
- Limit: a room is one rectangle; the home may have any outline.

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| server → canvas | everything, same places | — | — | swap in one frame | — |
| flat → 3D | home, light, names | temperatures fade | walls out of their lines, plate behind the name | 700 after seen, spring 120 / 17 | turns back at its speed |
| home → room | controls | names into the light 1.6 × faster than the zoom, other rooms go pale | Back 8 px from its side, devices at rest | spring 210 / 27 | same |
| lamp asked → on | dot | pulse | light by 13 / s | pulse at once, light after the answer | goes on from its level |
| blind | window | sun shortens | wall colour over the glass | 0.62 / s | turns around |
| no answer | device | pulse | red ring or dot at the same place | ≈ 250 | new request takes it away |
| other colours | shapes | — | mix of both looks, card too | 260 | starts from the mix |

Script time per frame against the mock (390 px, 3×, headless Chromium, median / worst ms): turn 0.6 / 1.5 (mock 0.8 / 3.0), room 0.6 / 1.1 (0.8 / 2.1), new colours 0.3 / 0.4 (2.7 / 6.8); processor ×4 slower: turn 2.2 / 5.6 (2.7 / 7.4), new colours 0.9 / 1.6 (9.6 / 10.5).

## LightTile (`CellSlider tap="toggle"`)

- Tap = off / back to what it was (`onValue` 0.7, blind 1, when it was < 5 %). Drag 1:1 from where the light is, < 4 % on lift = off, 9 px past an end. Enter / Space = tap, arrows `keyStep` 5 %.
- Fill in two layers: `--cell-slider-level` (asked, pale) under `--cell-slider-true` (full). `shape` square / row. `tone` = same data as LightPad.
- Tap after no answer = `onRetry`.

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| off → on (asked) | name, icon | "Off" up and out | pale fill from the start edge | fill glides, words 110 / 100 | next tap turns round from there |
| asked → true | pale fill | — | full fill over it | glide when the lamp answers | goes on |
| no answer | name, icon | pale fill back to true | "No answer" | same | tap = retry |
| finger | everything | pill hidden at rest | pill in the fill | 1:1 | lift keeps the value |

## ClimateDial

- `RadialDial` 10 to 30, step 0.5, a mark per step. Handle = asked, dot (r 151) = room, marks between them coloured (CSS, from two angles). No own drag code.
- Rest: `plan` + known time + room right + nobody there for 1300 ms → ring = day: 48 half hours, 24 at the bottom, length `7 + (T - lowest) x 3.6 + 3` (6 to 34), now + 6 in the text colour; handle turns to the hour the short way. First tap only wakes (way < 6 px); mouse over it or keyboard focus wakes too.
- Time: `time`, else the clock of the device once seen (server does not know it, page starts as a dial).
- Three `Veil`s: warm rises, cool sinks (strength 0.5 + gap / 10), green 0.6 → 0 in steps until 6.4 s, then 0 frames.
- Words: head + line below; `minutesLeft` given by the app, else "To 22°".

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| rest → dial | number, buttons, marks at the same angles | long marks shrink to their place, hours fade | handle turns back to its value, dot | 180, words after 220 | goes back out |
| dial → rest | same | dot | marks grow from the handle outwards | 260 + up to 260 later | shrinks from there |
| right → heating | number | green | warm light, flame, marks up to the handle | with the first step | other direction = cool |
| reached | dial | warm light | green, check | then rest | a turn heats again |
| no answer | dial | — | handle back to `value`, red words + "Try again" | dial spring | new request |

## BlindControl

- No canvas: slats, pile on the rail and light on the floor are CSS from `--blind-control-open` (registered number, linear transition = `speed` 0.62 / s; 0 while a finger holds the grip and nothing is `asked`: the blind is where the hand is) and `--blind-control-tilt` (spring 180 / 19). Server picture = final picture.
- Finger lifts by the rail only (52 px band), sideways tilts anywhere (150 px, rest on a quarter). Mouse pulls anywhere. Reason: a scroll that starts on the window changes nothing (mock: whole window).
- Grip + pale line = asked, blind = true. Buttons `stops`. Two range inputs (blind, slats).

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| button | window | — | grip glides to the place, pale line with it | 180, blind follows at motor speed | turns round where it is |
| pull | grip under the finger | — | blind follows | 1:1 / motor | lift = asked |
| tilt | rail | light strips narrow | slats widen | 1:1, spring | caught in the turn |
| no answer | blind | pale line | grip back, red words | 180 | new request |

## DoorLock

- Hold 700 ms (slack 14 px, scroll takes it away), tap locks. Keys: hold, or press twice in 4 s. Screen reader: two clicks.
- Ring: fills while held, pale + slow pulse while asked, runs down with `relockAfter`; every change starts from where it is seen. Shackle moves only when the lock has answered.
- Glyph = padlock of two shapes (shackle, body): only the ring's lock is drawn by us, as in the mock; no library icon has parts that move.

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| hold | lock | — | ring from the top | 700 linear | runs back, 260 x share |
| held → asked | ring | full colour → pale | "Unlocking" | 120 | — |
| answer | ring | black | shackle up 4.2, green | spring 420 / 15 | — |
| open → locking | ring where it is | green | runs on to full, pale | 260 + 260 x rest | — |
| locked | lock | ring fades | shackle down | 320, spring 620 / 26 | — |

## Showcase "Home"

- `showcase-home`: HomePlan on top, below it scenes + door (nobody in a room) or lamps, heating, blind of the open room; one `createHouse()` of `createDevice`s behind all of it; LightPad in a Sheet.

## Status words

- `swapText` preset `status` (cdk `text-transition`): old words leave in 110 ms, new ones start after 100, letter by letter (11 ms), 6 px. Texts that differ only in digits move only the digit.

## State

- Slice 1 built 2026-12-24: cdk `device`, `light-tone`, `home-plan`; ui `light-pad`, `scene-button`, `home-plan`; docs pages, 11 examples, tests.
- Slice 2 built 2026-12-24: cdk `day-plan`, `door-lock`, `blind-control`, `slider/grab`, slider touch; ui `light-tile`, `climate-dial`, `blind-control`, `door-lock`, `cell-slider` additions; showcase Home; docs pages, 11 examples, tests.
