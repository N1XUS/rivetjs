# Smart home devices (2026-12-24)

Status: mock approved 2026-12-24 ("Build all eight"); slice 1 built (see "State"). Mock = reference for look, motion, numbers: `.artifacts/ui-components/devices/` (`page.src.html`, `*.js`, change table `TABLE.md`; local, gitignored). Base: `2026-12-24-home-components-design.md` (device contract), `2026-12-23-touch-components-design.md` (gestures).

## Set

| Component | cdk | Slice |
| --- | --- | --- |
| `SensorTile` + `.Group` | `sensor-tile` | 1 |
| `DeviceTile` + `.Group` `.History` `.Timer` | `device-tile` | 1 |
| `EnergyFlow` | `energy-flow` | 1 |
| `CameraTile` | `camera-tile` | 2 |
| `RuleSentence` | `rule-sentence` | 2 |
| `TvRemote` | `tv-remote` | 2 |
| `RoverMap` | `rover-map` on `home-plan` | 3 |
| `WateringZones` | `watering` (`planWatering`) + `home-plan` | 3 |

Shared: `@rivetjs/cdk/day-axis` (hours of a time zone, time text), `reshaper` in `@rivetjs/cdk/gestures`.

## Rules for all eight

- Values, history, state, "asked" = live props. Changes = callbacks, may return a promise. No timer in the library stands for an answer; simulations live in examples.
- Device contract (`DeviceState`): `value` true, `asked` pale, `isUnanswered` red with a reason + another try.
- Black = text and icons. Chart marks, dots, robots = accent; lines = middle grey (`color-mix` of `--muted`); no line across a chart. Red / amber always with words or a band.
- Time: `now` (ms) from the app, so server and browser say the same; `timeZone` = where the home is, default `"UTC"`; words from `Intl` in the locale, `labels` for the rest. Time runs left to right in every language.
- First picture complete from the server: SVG / HTML, no canvas in slice 1.
- 0 frames at rest, off screen, hidden tab. Free motion slows down and stops after 6 s unless something really runs.
- A finger writes transforms (+ stroke widths in EnergyFlow); releases = sampled springs as browser animations.
- Reading a chart = hidden `input type=range`: arrow keys, Home, End, `aria-valuetext`. Escape or leaving it = back to now (no timeout: mock had 2.5 s, too short for a screen reader).

## SensorTile (cdk `sensor-tile`)

- Props: `name`, `history` (points `{ at, value }[]` or `(at) => number | undefined`) or `events` (`{ from, to? }[]`, on / off sensor), `value?` (live, else end of the history), `now`, `span` 24 h, `range?` (scale), `comfort [low, high]`, `limits { value, side: "below" | "above", level: "warning" | "danger", text? }[]`, `note?`, `formatOptions` / `valueText`, `timeZone`, `alarm`, `onAlarmAction`, `onScrub`, `labels`, `children` = pieces over ours, or a function = the tile from its parts (`Plot` `Hours` `Water` `Name` `Value` `Note` `Extra` `Action`, `useSensorTile`).
- Curve: monotone through the points, sampled every 1/240 of the span, `undefined` = gap. Colour by height = one vertical gradient. Band behind it, full width of the tile.
- On / off: 48 marks; a mark is as tall as the minutes it was on in that half hour (14 px + 1 px per minute).
- At rest: value now, under it the worst value and its time, or "Fine all day". Reading: value and time at the finger, limit in words.
- `.Group`: gives `now`, `span`, `timeZone`, one shared time (`createSensorTime`, told by `onScrub`), and the alarm layout. Alone a tile reads alone and shows an alarm in its own box.
- `alarm { title, text?, kind?: "water" | "other", action?, isOver?, isAsked?, isUnanswered? }`. `onAlarmAction` promise: pending = asked, rejected = no answer. `isOver` = water sinks, button goes, tile stays until `alarm` is gone.

DOM: `[data-sensor-group]` > `[data-sensor-tile]` > `[data-sensor-plot]` (`[data-sensor-line]`, `[data-sensor-window] > * > *`, `[data-sensor-marks] > i`, `[data-sensor-dot]`), `[data-sensor-name|value|note|extra]`, `[data-sensor-value-text|note-text]` (where words are written), `[data-sensor-pool] > [data-sensor-water]`, `input[type=range][data-sensor-input]`. Written by cdk: `data-reading`, `data-held`, `data-level`, `data-raised`, `data-lowering` (tile), `data-level` (note), `data-ahead` (mark).

## DeviceTile (cdk `device-tile`)

- Props: `name`, `icon`, `value` / `asked` / `isUnanswered`, `onChange(next)`, `status` (words: "82 W"), `progress` 0 to 1 (a job: fill = how far), `isFinished`, `isTimed` (ring), `isOpen` / `defaultOpen` / `onOpenChange`, `children` = the open part, or a function = the tile itself from its parts (`Icon` `Name` `Status` `Extra` `Switch` `OpenButton` `CloseButton` `Panel` `Detail`, `useDeviceTile`), `labels`.
- Round button = `role="switch"`. Not our `Switch` / `CellSwitch`: those are a thumb on a track / a row; behaviour (one press = other value) is the same.
- `.Group`: grid of two; an open tile lies over the group, the others step back and are `visibility: hidden`. The tile itself grows (one element, no copy): switch and focus survive.
- `.History { values, labels }` bars grow from their base; `.Timer { label, options, value, onChange, children(minutes) }` chips (`.TimerOption`), press again = off.
- `isFinished`: words, full fill, one hop of the icon. What to do after it (reminder) = words of the app in `.Timer`.

## EnergyFlow (cdk `energy-flow`)

- Data: `moments { at, sun?, battery?, grid?, home, car?, store? }[]` in kW; battery + charges, grid + buys; missing `battery` / `sun` / `grid` / `car` in all moments = no such place. `grid` may be left out per moment: it is what is left over.
- Places: sun, battery, grid, home; car as a fifth, fed through the home. More users: not supported, add them to `home`.
- `energyFlows(moment)` = streams (sun → home / battery / grid, battery → home, grid → home / battery, battery → grid, home → car); width = kW × scale, scale from the largest moment.
- `now` splits what was measured from what is expected (pale, words "Expected: …"). Dot on the use curve, no bar.
- SVG on both sides from the same pure functions (`energyLayout`, `energyRibbons`, `energyDay`).

## CameraTile (cdk `camera-tile`)

- Props: `name`, `now`, `span` 24 h, `picture(state)` (video, canvas, image) or `src` + `alt`, `children` = the layout, `preview` (tiny picture, soft until the live one has come), `events { at, text?, box? }[]`, `motion?` (0 to 1, even steps), `at?`, `onSeek(at | null)` (every frame, `null` = live), `onSeekEnd(at | null)` (promise = picture on its way), `isLoading`, `cover: DeviceState<boolean>`, `coveredAt`, `onCoverChange`, `onTalkStart` (promise = line is made) / `onTalkEnd`, `talkLevel?()`, `isUnanswered`, `answeredAt`, `onRetry`, `timeZone`, `locale`, `labels`.
- Parts: `View` (`Picture` `Overlay` (`Shade` `Tag` `Caption` `LiveButton` `RetryButton`) `Lid`) `Track` (`Thumbnail`) `Actions` (`TalkButton` `CoverButton`); `useCameraTile()`.
- Events are stops of the drag; box = frame, picture leans in. Page Up / Page Down = event before / after.
- Covered = what the camera said. Asked = pale lid, picture still there. Covered: picture + everything over it `visibility: hidden`, `inert`; uncovered: picture first, then the lid leaves.
- Talk: hold (finger, Space, Enter), starts after 120 ms; shorter = "Keep holding". Bars = `talkLevel`; without it one slow wave ("line is open"), no invented voice.
- No callback = no button. Light of the hour = the example's, not the library's.

## RuleSentence (cdk `rule-sentence`)

- `parts (string | { slot, before?, after? })[]` = order of the language; `before` / `after` come and go with the value. `slots { id, label, value, options? { value, text }[], control?: ({ value, change, close }) => Content, text?, noneText?, addLabel? }[]`, `onChange(slot, value | null)` (promise: pale, failure: old word back + "Not saved"), `isEnabled` / `onEnabledChange`, `next`, `runs { when, text, isFailed? }[]`, `onTry() → steps | Promise | AsyncIterable`, `labels`.
- Parts: `Header` (`Name` `Switch`) `Sentence` (`Runs` `Run`, `Options` `Option`) `Footer` (`Status` `TryButton`); `useRuleSentence()`. Words and slots = ours.
- One change = one `update` (choice + closing): everything goes to its place at once. Same line slides, other line leaves and arrives.
- Slot = button + listbox in place, own keys in the cdk module, not `ListBox`: the option element flies into the sentence, the list stands in the card (no overlay).
- Whole sentence once for screen readers; loose words `aria-hidden`; `dir="auto"` on sentence, slots, options.

## TvRemote (cdk `tv-remote`)

- `name`, power = `value` / `asked` / `isUnanswered` / `onPowerChange`, `onMove(direction, steps)`, `onSelect`, `onBack`, `onHome`, `onLean(x, y)`, `volume` / `onVolumeChange`, `isMuted` / `onMutedChange`, `isPlaying` / `onPlayPause`, `labels`. No callback = no key; no `volume` = no bar.
- Children = the layout (default `Controls`, `Keys`, `Status`), the picture goes into `.Screen`; parts, `useTvRemote`, `useTvRemoteScreen` since 2026-12-26: `libs/ui/src/components/tv-remote/index.ts`.
- `.Shelves { rows { title, items { id, title, src }[] }[], focused, defaultFocused, onFocusedChange, isOpen, defaultOpen, onOpenChange, progress }`, listens to the remote by context. OK opens, OK on an open one = play / pause; Down, Back, Escape close.
- Pad: 54 / 46 px a step, quick swipe up to 3, lean before a step, tap = OK, arrows as buttons for people who cannot swipe. Sides stay in RTL, "next" follows the direction of the shelves.

## Garden + map (cdk `home-plan`)

- `HomePlanShape.garden?`: `lot`, `zones { id, name, box, kind: lawn | bed | trees, heads? }`, `trees`, `bushes`, `well`. Without it nothing changes, nothing is drawn, code not loaded by `attachHomePlan`.
- `attachHomeMap`: one fixed side (−18°, 0.66), two places `home` / `garden`, one camera 90 / 19; ground + standing things kept as pictures; `under` / `over` / `step` for what moves. Server SVG = same numbers (ui `home-plan/home-map.tsx`, internal).

## WateringZones (cdk `watering`)

- Props: `zones { id, name, minutes, portion?, soak?, pressure?, flow? }[]`, `settings { gap, season (factor), pump? { stopAt, goAt, rest, full?, falls?, rises?, giveUpAfter? } }`, `startsAt`, `progress?` (app), `skip? { text, isRain? }`, `plan?`, `colors`, `maxMinutes` 30, `onZonesChange / End`, `onSettingsChange / End`, `onStart / onStop / onWaterAnyway` (promise = pale, failed = red), `timeZone`, `locale`, `labels`.
- Parts (2026-12-26): `Stage` › `Map` › `MapZone`, `Settings` › `Setting`; `Sentence`; `Timeline` › `Zones` › `Zone` › `ZoneName` `ZoneLane` `ZoneValue`, `Pump` › `PumpName`, `Axis`; `Actions` › `StartButton` `SettingsButton`; `children` = the layout; `useWateringZones()`, `useWateringZone()`; props `limits`, `formatPressure`, `formatVolume`. Lanes keyed by the list of ids. Start button only with something to do.
- Forecast = pure (`planWatering`): parts + soak, gap, minimum rest, hysteresis, dry well. No `pump` = no row, pauses by time.
- Lanes 30 px, 44 px on `pointer: coarse`. Drag = minutes, press = settings of the zone in the place of the map, gear = season, pause, rest.

## RoverMap (cdk `rover-map`)

- Props: `plan`, `robots { id, name, state, dock, order, place?, parts?, at?, track?, part?, left?, result?, problem? }[]`, `robot / defaultRobot / onRobotChange`, `onOrderChange(robot, order)`, `onStart / onPause / onDock` (promise = pale, failed = red), `colors`, `locale`, `labels`.
- `state`: `idle`, `run`, `pause`, `caught`, `back`, `done`. All from the app; no clock, no estimate of our own (`roverPath` works one out).
- One map, two places; robot on a second canvas above the names; `Segment` between robots.

## Change table, slice 1

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Sensor, reading starts | line, tile | the part after the finger pales | value and time under the finger, in all tiles | at once | - |
| Sensor, let go | line | time in words | now | spring 150 / 25 with the finger's speed | grab it again |
| Sensor, new value | tile | changed digits | new digits | `status` words | goes on |
| Sensor, alarm | names | curves pale, "Dry" up | tile grows to the first row, water rises, button from 8 px below | tile 210 / 28 at once, water 1 s, button 160 later | turns back at its speed |
| Sensor, action | tile | button's words | "Asked", pale; or red reason + try again | with the promise | - |
| Sensor, alarm over | tile | water sinks, button | "Valve closed" | 1 s | - |
| Sensor, back | names | - | tile goes to its place, rows become tiles, drawings once these have arrived | 240 / 31 | same |
| Device, on / off | icon, name | words | pale fill, then full | press 0, full with the answer | asks again |
| Device, no answer | tile | fill goes back | red button, "No answer" | with the answer | press asks again |
| Device, opens | icon, name, switch travel | other tiles step back | surface grows, words grow, bars from their base 9 ms apart after 90, detail line after 200 | 300 / 30 | turns back at its speed |
| Device, closes | same | open part pales in place | other tiles | 380 / 37 | same |
| Device, finished | tile | rest time | words, full fill, icon hops once | once | - |
| Energy, time moves | places, curve | a stream thins out to nothing | a stream grows from a hair | under the finger | follows the finger |
| Energy, "Now" | same | button back towards the time | streams run through all times between | one spring 90 / 19 | grab it again |
| Energy, new data | same | - | widths go over | 300 | goes on from there |
| Energy, at rest | streams | drift slows down | - | after 6 s | touch wakes it |
| At rest, all | everything | - | - | 0 frames | - |

## Change table, slice 2

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Camera, back in time | track, marks | "Live" | time in its place, Live button from the side | under the finger, release 180 / 26 | grab it again |
| Camera, event | picture | - | frame closes in from 1.35, picture leans in, words from below | 260 / 26, out 380 / 36 | turns back |
| Camera, live | track | time, button | needle runs to the end 120 / 22, soft picture, then the sharp one with the promise | - | a drag wins |
| Camera, covered | track (pale) | picture, under the lid | lid out of its button, pale until answered | 190 / 28, away 260 / 34 | turns back |
| Camera, talk | both buttons | words of Cover | bars out of the middle of the button | after 120 ms hold | let go |
| Camera, no answer | last picture, dark | - | "No answer since", Try again | state / enter roles | - |
| Rule, slot opens | sentence | last runs, down | options out of the slot, 22 ms apart | 300 / 28 | goes back from there |
| Rule, choice | words on their line slide | old word up, words of another line | chosen option flies into the slot 260 / 28 | with the closing | next change starts there |
| Rule, condition | rest slides | plus / words up | words out of the side after 80 | 300 / 30 | same |
| Rule, try it | sentence | - | slot after slot, then the result | 340 each | press stops |
| TV, move | rows | focus of the old picture | next rises, row slides 260 / 30 | leans first | next swipe adds |
| TV, OK | shelves under it | - | picture out of its place 280 / 30 | title after 160 | Back turns it round, 360 / 36 |
| TV, volume | - | bar to the edge after 1.2 s | bar from the edge | under the finger | - |
| TV, power | remote (pale) | picture into the dark | pale key, then full or red | with the answer | asks again |

## Change table, slice 3

| From → to | Stays put | Leaves, where to | Comes, out of what | Order and ms | Interrupted halfway |
| --- | --- | --- | --- | --- | --- |
| Watering, minutes | other lanes up to here | - | end under the finger, later pieces slide | 1:1, rest 300 / 33 | cancelled = old minutes |
| Watering, settings | sentence, lanes, buttons | map up 8 px, exit role | rows from below | after 60, 28 apart | turns back (transitions) |
| Watering, new piece | piece before | - | off the end of the one before | 300 / 33 | goes on from there |
| Watering, rain | outline of the plan | water sinks out of the lanes, 34 per zone | rain over the garden 3.2 s | enter role | comes back up |
| Watering, start | plan | Water now | tag of now, full water from the left | state role | Stop |
| Watering, dry well | what was | what would come | red line, red sentence, Try again | state role | - |
| Rover, room chosen | name | number folds in, later numbers count down | pill fills, number grows out of the name, floor tints | state / move roles, floor 240 | turns back |
| Rover, pressed while it drives | all | - | the name shakes, 4 px | 300 | - |
| Rover, start | map, sentence row | play icon turns away | pause icon, words | pale until answered | - |
| Rover, report | track | - | robot glides on, track grows behind it | time between two reports | goes on from where it is |
| Rover, caught | track, place | accent | red robot, shakes once, red sentence | 300 | - |
| Rover, other robot | switch, buttons | names of the old place | camera goes out or in, other names | 90 / 19 | turns back at its speed |

## State

- Slice 1: built 2026-12-24 (cdk `day-axis`, `sensor-tile`, `device-tile`, `energy-flow`, `reshaper` in `gestures`; ui parts, 12 examples, docs). Slice 2: built 2026-12-24. Slice 3: built 2026-12-25 (WateringZones, RoverMap; no change to `NumberStepper`, its `valueLabel` was there).
- Differences from the mock, slice 1:
  - Reading by keys ends with Escape / blur, not after 2.5 s. End key of EnergyFlow = end of the day, not now.
  - No canvas: drawings are SVG / HTML from the server.
  - Asked alarm: button keeps its words and goes pale, the note says "Asked, no answer yet".
  - DeviceTile fill moves on the role tokens, not on a spring; bars are accent-tinted; no copy of the tile when it opens.
  - EnergyFlow scales as a whole under 326 px; dots drift by CSS / browser animations.
  - Colours and times follow our theme and the locale ("3:10 PM" in en-US).
- Slice 2: built 2026-12-24 (cdk `camera-tile`, `rule-sentence`, `tv-remote`, `clockText` in `day-axis`; ui parts, 12 examples, docs).
- Differences from the mock, slice 2:
  - Track = 72 HTML marks from the server, no canvas.
  - Going live waits for the app's promise, not for 0.9 s.
  - Talking without `talkLevel` = a regular wave, not an invented voice.
  - Rule: brightness slot = options, or a control of the app; plus sign keeps its place when a value is taken away.
  - Cover keeps its word only where it fits beside "Hold to talk"; else icon alone (320 px, Ukrainian).
  - TV: mute is one of the keys; the screen shows a title on a dark label instead of a gradient.
- No layout per frame under a finger (slices 1 and 2): text that changes stands in fixed `contain: size layout` boxes that are no flex / grid items; changing digits still have to be shaped, so those small boxes are laid out, the page is not. A needle / dot as large as its track stands in a cutting `__rail`, or the page gets wider. A tap on Cover animates the width of two `TextSwap`s (house motion): laid out inside contained boxes, not under a finger.
- Differences from the mock, WateringZones:
  - Lanes are SVG in the page, not a canvas; complete without code.
  - 44 px lanes for fingers (mock 30); sentence has room for two lines; axis shows at most four times.
  - Map from one fixed side (mock: a different angle per view); doors stand open, no lamps.
  - Name of a zone in the settings, not "Minutes"; settings close with Escape.
  - After a dry well no line is drawn for what would have come.
- After the first production build (2026-12-25):
  - Settings take the focus from the map and give it back (the map goes `inert`: Escape was lost before). Steppers = subgrid, all as wide as the widest. Content of the settings stays while they fade.
  - Lanes and pump have a height of their own: Chromium 153 may give a stretched grid cell with a clipped `use` height 0 when a colour changes soon after load. Pinned in `libs/ui/tests-components/watering-zones.test.ts`.
  - Every second time of the axis goes when two would touch (any font); first hour of SensorTile keeps inside the tile.
  - Corners nest: CameraTile view 24 px, all in it 8 px from the edge (24 = 16 + 8).
  - EnergyFlow: the sentence gets a row of its own when "Home" leaves less than 10 em.
- Differences from the mock, RoverMap:
  - The robot shakes when it is caught, not the whole map; a locked room shakes its name.
  - The robot is drawn above the names (second canvas).
  - Minutes come from the app; no built-in guess. No timer behind "Done".
  - The switch is our `Segment`; a mower's zones are outlined, not tinted.
