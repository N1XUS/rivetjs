# Numbers (2026-12-24)

- Status: slice 1 built (`Slider`, `ColorSlider`, `NumberField`, `NumberStepper`). Slice 2: rating, reactions, kpi, trend. Slice 3: progress bar and circle, meter.
- Code: `libs/cdk/slider/motion.ts`, `libs/cdk/number-field/motion.ts`, `libs/cdk/number/picture.ts` (digits over a text), seams in `slider/behaviour.tsx`, `number-field/behaviour.tsx`, `number-stepper/{hold-motion,moving-text}.ts`. Mock and change table: `.artifacts/ui-components/numbers` (`TABLE.md`).
- Idea: **the number is the thing that moves, what caused it moves first.** The value is there at once; motion shows how it got there.

## Digits

- One direction per change, everywhere (user, 2026-12-25): the number grows = every digit that changes moves up, 9 → 0 too; it shrinks = every one moves down. Same rule for a number inside a text (`isFalling`, `text-transition/number.ts`)
- Roll only for a step (button, wheel, key) and for a number from outside. Up for more, down for less, 200 ms, the next one takes over from where they are (`rollNumber`, `motion: "step"`).
- Never for typing, for what typing leaves behind (blur, Enter), for a number not in view, under a finger or a held button.
- `NumberField`, slider output: element keeps its text, caret, focus, bindings; a picture of the text rolls above it, `aria-hidden`, gone at rest, original hidden by `-webkit-text-fill-color` for that time. Range output: each number is a part of its own.
- `NumberStepper`: the display itself rolls. One text, no span per character: digits in elements of their own turn round in right-to-left text.
- Page that wakes up with a new number: rolls from what the server wrote.

## Held button

- One part for field and stepper: `holdNumber(press, button, options)`.
- Mouse steps on press, finger on lift (React Aria). After 350 ms it counts. Pause: field 110 → 45 ms, stepper 210 - 14n → 90 ms. Field: 1, after 10 steps 5, after 24 steps 10 at once (`heldStep`).
- Touch and pen: number above the finger, 22 px over the button, 40 high, 8 px inside the screen, on `body`: fields stand in dialogs, cards, lists that cut off. Grows out of the button, returns into it. Mouse: none, the field is in sight.
- Ends: lift, `pointercancel`, scroll of what holds the button, blur of the window, disabled, removed. Before it counts, 10 px of way end it (scroll). While it counts the page is held (`holdTouch`).
- Limit: nudge once, waits there.
- Collapsible stepper: stops one step before nothing.

## No room

- Number moves 4 px against its limit and back, 220 ms. Arrow keys, Page keys, press on the pale button.

## Pulled label

- `isScrubbable`, not default: a label that moves is a surprise in a form. 3 px = one step, from the number at the start of the pull. Sideways after 4 px, up and down scrolls. A click still focuses the field, a pull does not.

## Words for values

- `valueLabel(value)` on `NumberField` / `NumberStepper`, `string | undefined`. Announced on a step, describe the input (`aria-describedby`). The input keeps the number.
- Stepper shows them and holds the width of the longest text of its range (up to 200 values, three longest laid out).
- Slider has the same prop since 2026-12-24 (always a string).

## Out of the plus button

- `isCollapsible` on `NumberStepper`, not default: 0 is a number for guests, nothing for goods in a cart.
- Pill = two nested windows moved against each other, transforms only. Plus stays where it is. 1: bin instead of minus. Focus goes to plus before what had it is hidden.

## Slider

- Places stay percentages in `left` / `width` (server, resize, no script). Motion = offset from them: `translate` on thumbs, `transform` on the fill, `scale` of the track. All gone at rest.
- Springs without swing: to a finger or a step 2500 / 100 (~160 ms), from outside 900 / 60 (~260 ms). Interrupted: from place and speed.
- Press on the track: way of the thumb goes on while the finger moves, so it catches up.
- **Thumb exactly under the finger**: pixels are counted between the borders of the track. Percentages count from there; counted over the whole track the thumb fell behind (11 px after 150).
- Past the end: `resist` ≤ 10 px, back with 900 / 60. Length of the track is measured once per drag.
- Finger down on a thumb: `data-touched`, thumb a little larger, before anything is decided.
- Sideways: ratio 0.5 on the thumb, 0.8 beside it, after 6 px. Page held by `holdTouch`.
- Bubble: **default on in ui**, `showBubble={false}`. Reason: the output stands in the far corner, away from eye and finger. None for thumbs with content of their own, none in `ColorSlider` (thumb shows the colour). 8 px inside the screen, below / right without room above / left. Two thumbs held: 4 px apart, each gives way by half.
- `snap="drag"`: thumb goes from step to step in 160 ms.
- Marks follow the value (nearest), dots the colour they lie on.

## Bar, ring, meter

- One clock for fill and number: spring 100 / 20 without a swing, last step to 100 % 169 / 26, so the end is seen before the app takes the bar away
- New value: takes over place and speed, no queue. The page holds the final value from the first moment, only the picture is on its way
- Unknown → known: goes on from the piece that runs, the number stands there at once (nothing to count from). Ring: its turn ends first. Known → unknown: fades in, 140 ms
- Done (`value` = max): number leaves (120 ms), then the tick is drawn (`ProgressCircle.Check`, enter role)
- Failed: `isFailed`. Colour alone would not stop a loop, done needs no prop, words and "Try again" belong to the app
- Outside the screen: at once

## Stars

- Filled star behind a window, both only move (no `clip-path`). CSS fills them without script; script adds the order and the hop
- New stars 45 ms apart, left to right, hop a quarter of their size, 380 ms, scale 1.22. Taken away: last first, 30 ms apart, no hop
- First press of a cold page: stars are filled already, they still hop
- Finger: slides after 7 px sideways, stars follow without waits, `onChange` once when it lifts. Up and down scrolls
- Mouse over: stars up to the pointer pale (45 % of the colour), chosen ones stay
- Average: CSS only, nothing to load for a page that never changes

## Reactions

- Emoji hops when I choose it (56 % of its size, 420 ms), never for others or when I take it back. Count rolls 60 ms later
- Chosen: soft colour, no line round it

## Figures (Kpi, TrendChip)

- Order: digits 0, chip 60 ms. Arrow = one icon that CSS turns over
- No state, no effect: `libs/ui/src/utils/rolled-text.ts` sees the new text in the binding that writes it, so a page of figures that never change ships nothing
- `isPending`: old figures stay, pale after 120 ms. The chart is the app's: `Sparkline` draws a new line at once

## Reduced motion

- Values, thumbs, digits at once. Bubble and held number fade. A finger still pulls freely, a button still counts.

## API

| | cdk | ui |
| --- | --- | --- |
| Slider, ColorSlider | `motion={sliderMotion({ hasBubble, bubbleClass, fill })}` | `isAnimated`, `showBubble` (not ColorSlider) |
| NumberField | `motion={{ hold, roll, settle, refuse, pull }}` | `isAnimated`, `isScrubbable`, `valueLabel` |
| NumberStepper | | `isAnimated`, `isCollapsible`, `valueLabel` |
| ProgressBar, Meter | `motion={progressMotion({ kind, fill, output })}` | `isAnimated`; ProgressBar, ProgressCircle `isFailed` |
| ProgressCircle | | parts `Output`, `Check` |
| Rating, EmojiReactionButton (+ `Count`) | | `isAnimated` |
| TrendChip, Kpi.Value | | `isAnimated`; part `TrendChip.Value`, `Kpi isPending` |

- cdk without `motion`: as before, not a byte of it is loaded.
- State: `increment(state, count)`, `decrement(state, count)`, `valueAfterSteps`, `formatNumber`, `valueWords`, `decimalSign`.

## Sizes

- Field 36, on touch 44, buttons 44 wide. Stepper `md` 36 / 44, `sm` 28 / 36, `lg` 44 / 48. Slider 20 high, on touch 44 to hit, a thumb 60 × 52.
- Stars you press: `sm` 20, `md` 24, `lg` 28, on touch 24 / 28 / 32 in 44 × 44. Stars you read: 16 / 20 / 28 as before
- Reaction: 28 / 32 / 40, on touch 32 / 36 / 40, 44 to hit

## Known limits

- Digits run on the main thread: a blocked page holds them, the value is there. Thumb, fill, bubble, track, held number, nudge, pill do not need it.
- One small layout per finger move of a slider: `left` and `width` are written.
- Colour slider: the track has no larger hit area, its `::before` / `::after` are caps. The thumb has.

## Any styles

- Nothing of our own look is written in the scripts: places come from rectangles, text styles from the element, again on every change
- Copy of a number: every computed text style is taken over, its place is measured (zoom and scale around it included), an output's copy is put on the letters. Test: `libs/cdk/tests/number-picture.browser.test.ts` (17 looks)
- Changes at once instead of rolling: a text longer than its field, several lines, right-to-left texts with a sign, a unit or a currency (browsers reorder them), letters of right-to-left scripts
- Fonts need `font-kerning: none` on the text that rolls (ui has it), or the letters close up by a fraction of a pixel at the end
- Fonts without equal digits: a digit's place takes the new digit's width at once (`text-transition/roll.ts`), its neighbours move by the difference
- Bubble and number above the finger: middle and screen edges are CSS sums over their own size (`max(8px, min(x - 50%, screen - 100%))`), never measured letters
- Slider thumb: `--slider-thumb-length`; the ends of the track follow it
- Collapsible stepper: the way of the pill is `100cqw - 100cqh` of the real pill; its colour `--number-stepper-fill`. Padding other than equal on all sides leaves the plus button off the middle of the circle
