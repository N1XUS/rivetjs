# Recipes: helpers, numbers, traps

Numbers are starting points that were tuned by eye with the owner. CSS uses role tokens (`libs/ui/styles/CLAUDE.md` "Motion"); `libs/ui/tests/motion-tokens.test.ts` rejects literals.

## Which helper

| Need | Use | Not |
| --- | --- | --- |
| A finger lets go of something | `springValue` from `@rivetjs/cdk/gestures` (browser animation from sampled spring) | `Motion1D`, own frame loop: 60 Hz in Safari |
| Drag, hold, wheel pull | `attachDrag`, `attachHold`, `attachWheelPull` | own pointer listeners |
| Neighbours move because something grew or left | `glide(elements, change)` | animated height, margin, top |
| A status line, label or step changes | `swapText` / ui `TextSwap` (`blur` for lines, `letters` for 1 to 3 words, `animation={sharedLetters}` when equal letters should travel) | cross-fade of two texts |
| Digits | `rollNumber` / ui `AnimatedNumber`; `motion: "step"` (default of `AnimatedNumber`), `stagger: 26`, `delay: 65` per following number | re-keyed characters |
| Small shape becomes a panel | `@rivetjs/cdk/morph`, ui `Morph`, `ItemMorph`, `LivePill` | fade between two boxes |
| Light that carries a state | `drawVeil(layer, { colors, intensity, speed, isActive, isPaused })` | CSS gradient animation |
| Entrance only, CSS | `@rivetjs/motion` or role tokens | script |
| Overlay | cdk overlay layer + ui `Sheet`, `Drawer`, `Popover` | native `dialog` |

## Numbers

- Spring for a released thing: stiffness 320, damping 32 (no overshoot worth seeing). Growing: 260 / 26. Shrinking: 380 / 36. Playful, small things: 240 / 18. Calm settling (a face at rest): 70 / 15. Below `2 * sqrt(stiffness)` it swings past the target.
- Friction after a flick: speed × `exp(-2.6 t)`, under 9 steps per second the spring takes the nearest step.
- Words: old out 110 ms, 7 px, 3 ms between letters; new in 300 ms from 9 px, start at 100 ms, 11 ms between letters, blur 3 px on both.
- Resistance past the end: `resist(distance, limit)`. Slack at thresholds: 28 px long swipe, 10 px short. Drag starts after 6 px, a hold after 340 ms with 8 px of slack.
- Hold to confirm 700 to 1100 ms; let go before 35 %: explain instead of doing nothing.
- Asked but not answered: fill at 42 % opacity, full when the answer comes. Undo and "Done" close themselves after about 4 s, never while the pointer moves over them, focus is inside, the tab is hidden or motion is reduced.
- Success ending (sends, pays, cannot be taken back): 1. button closes to a circle, 2. waits, 3. fills green and the tick draws itself in 340 ms (`stroke-dashoffset` on the lucide icon's own path, never a new path), 4. the number it changed rolls.
- White on green (ticks, "Done"): `bg-success-strong` with `text-success-strong-foreground`. `--success` is a light green: white on it is 2.2:1, and its own foreground is black.
- Hover mark in a list: height of the row all the way, starts at most one row away, 120 ms `cubic-bezier(.12,.75,.25,1)`. One helper: `attachRowMark` of `@rivetjs/cdk/row-mark`.
- Number under a finger: shown above the finger while it holds, plain text, no rolling. It rolls for changes nobody drags.
- Loader turns into a line icon: exact geometry, no blending of points and no soft blob. Loader and icon are one line of one length on one track (circle, a small arc that touches both, the icon). It goes round, leaves the circle along the tangent, brakes evenly, stops as the icon. Word and colour change when it leaves the circle. Soft pouring is for bodies with mass (VoiceOrb), not for icons.

## One behaviour, whole

```ts
import { attachDrag, clamp, directionOf, resist, springValue } from "@rivetjs/cdk/gestures";

/** A row that slides aside by at most `width`. Position is the only state, so it can be caught in flight. */
export function attachSlide(row: HTMLElement, width: number) {
  const x = springValue(0, { pose: (value) => [[row, { transform: `translate3d(${value}px, 0, 0)` }]] });
  let from = 0;
  const gesture = attachDrag(row, {
    axis: "x",
    onStart() {
      from = x.get(); // where it is now, also in the middle of a flight
      x.stop();
    },
    onMove({ x: way }) {
      const at = from + way * directionOf(row);
      x.set((at < 0 ? resist(at, 40) : at > width ? width + resist(at - width, 40) : at) * directionOf(row));
    },
    onEnd({ vx, isCancelled }) {
      const side = directionOf(row);
      const landing = clamp(x.get() * side + vx * side * 0.12, 0, width); // where the throw would end
      const target = isCancelled ? clamp(from * side, 0, width) : landing > width / 2 ? width : 0;
      x.to(target * side, { velocity: vx }); // the finger's speed goes on
    },
  });
  return { ...gesture, close: () => x.to(0) };
}
```

Markup needs `touch-action: pan-y` for the first touch. ui starts it with `clientEffect(..., { when: "interaction" })` and passes the first `pointerdown` on with `press(event)`.

## Lines and charts

- New data bends the line that is there: one path, corners at the x places of both lines, every corner on a critically damped spring. Never erase and draw again (`trendLine` in `libs/cdk/currency-swap/line.ts`).
- A filter recolours a graph, it does not change its shape. Same data = same graph.
- No black: line in accent, past in grey, danger by the colour of the line, "now" needles in muted grey.
- On a coloured ground a chart is as wide as the ground (`ScrubChart isEdgeToEdge`): an area with four cut sides looks pasted in. Dots stay inside; under a card the area runs on.
- A line drawn by hand stays open unless its ends meet: 3 is no B, C no D.

## Safari

- Script motion runs at 60 Hz there, browser animations at the screen's rate. `linear()` easing is not accelerated, sampled keyframes are. A filter anywhere in the keyframes keeps the whole animation on the main thread: blur only short text.
- `clip-path` runs on the main thread there and redraws everything inside, every frame; a `transform` in the same effect goes with it. Fine for a small plain shape, lag for a panel, dialog or picture. A rounded opening with transforms only: four nested `overflow: hidden` frames as big as the whole, each pushed in from one corner, the inside pushed back (`doors` in `.artifacts/ui-components/dialogs/dlg.js`). Rows that close: `translateY` + opacity, gone before a neighbour cuts the words.
- What opened a layer stays where it is, seen, the whole time. Hiding it for the flight means it blinks back under the backdrop; a flying copy means two of them. A copy only where the layer covers its source.
- Proof that a motion is off the main thread: start it, then block the page with a busy loop for longer than it takes. What still moves is.
- Layers that leave together keep their last pose (`fill: both`) until the whole thing is hidden, then all are released at once. Released one by one = a flick. `film.mjs` past the end, plus `simctl io <id> recordVideo` at normal speed: brightness has to go one way.
- An animation with `delay` does not begin while the script is busy: put the wait into the first keyframes.
- `touch-action: pan-y` alone lets iOS take a slanted drag back for scrolling: `holdTouch` / `claimTouch` of `@rivetjs/cdk/gestures`. Test with a slanted path on a page that scrolls.
- `holdTouch` alone is too late in Chrome: it settles who may stop a scroll before `pointerdown`. Call `reserveTouch(element)` once when the motion attaches, unless `touch-action` already covers every direction of the drag. Test it with a slanted finger.
- A copy of text swapped for the original is seen as a jump: uncover the original with a mask.
- Changing the type of an input loses its scroll position; an input at `opacity: 0` is not scrolled to.
- Never an animated `scale` and a script-set `transform` on one element: place on the outer one, size on the inner one.
- `backface-visibility` does not hide layered children: swap `visibility` of the two faces at 90°. No `mix-blend-mode` in 3D. No blur through `ctx.filter`.
- `stroke-dasharray: 1` with round caps leaves a dot: `1 2`, offset 1.2.
- `touchmove` listeners added after the touch began are ignored: `touch-action` in the markup.
- A tap focuses nothing and scripted focus draws a ring: `moveFocus`, `holderOf`.
- A sticky header at the top edge tints the status bar.

## Traps everywhere

- Right to left in our styles: `@variant rtl { … }`. A bare `:dir(rtl)` is turned into a list of languages by the build and does nothing on a page that only sets `dir`.
- Page from the server, first change of a `<For>` list: its rows wake with the new data, so a row may be emptied before it is removed and a copy made then has no words. Copy the rows when the script attaches and use that for the first change. Counting children in a test hides this, read the text.
- A shadow out of a variable needs a fallback (`shadow-[var(--x,0_0_#0000)]`): without one the whole `box-shadow` is lost, focus ring too.
- A part kept inside its card has to watch its own size (`ResizeObserver`): words that swap change the width later, without a DOM change.
- A CSS rule for `.part b` also catches the `<b>` slots of rolling digits: spaces vanish. Use child selectors around text that is split into pieces.
- Text split into letters is announced letter by letter: real text stays, pieces are `aria-hidden` (`swapText` and `rollNumber` do this).
- A new target written while an animation holds the old one shows for one frame: write the final style first, then animate without `fill`.
- `Playwright`'s fake clock swallows errors thrown in animation frames: `film.mjs` reports them.
- Several things reacting to one state each ask the time themselves and drift apart: one source, one clock.
- Places of letters come from the page (`Range.getClientRects`), never from canvas `measureText`.
- New words come while old ones still leave: remove all leaving ones first, or a third press piles them up. Leaving words keep the colour they had.
- Place and colour of one part (switch, tab mark over text): `translate` and `background-color` as two transitions come apart by a picture in Safari, and with a fast start most of the way is done in it. Register one number with `@property`, give it the transition, compute both from it (`switch.css` `--switch-at`). Chrome does not show the fault: film the simulator.
- `:hover` stays after a tap and `:active` outlives the finger by ~150 ms on a phone: both under `@media (hover: hover)`, the script says "pressed" on touch.
- Safari paints one or two frames of the resting style before a motion that starts during a touch scroll: leave the parts at the start pose, write the end pose a few frames later
- Two marks in one list (current and hover): hover lies behind, is never drawn on the current row, goes out on press and comes back when the current one has arrived
- Words in the middle of a control: an odd line height (14 px × 1.5 = 21) leaves the text box on half a pixel and the browser rounds the letters down, up to 1 px low. `line-height: round(up, 1.5em, 2px)`; icon sizes that come from a ratio: `round(…, 2px)`. Measure the painted ink, not the box.
- An icon inside something pressable gets `pointer-events: none`: given as a prop it is a new element after the first touch of a cold page, and Safari forgets a tap whose target is gone.
- iOS draws the edge of a text selection itself, in the caret's hue without its alpha: transparent text that is selected shows a grey line. `::selection` and `clip-path` do not reach it; `text-indent: -2em` while something is selected does. Never on an empty field: its Paste menu goes away.
- Fill and handle of a slider: one value, written in the same frame. A transition on only one of them trails.
- What needs a title after a slide: title last. What acts on touch: when the finger lifts.
- Matrix: 7 or more styles (own font, padding, border, radius, zoom, RTL), first and last picture of the motion against rest, pixel by pixel.
- On a resumed page a `<For>` row that nothing wakes together with `attach()` comes to life later, at the first press on it, and writes its server style and attributes over what the script has set. Give the row one live binding that `attach()` changes (SplitBill: `data-in`).
- A shadow a theme may set goes in as `@apply shadow-[var(--token,…)]`, not as plain `box-shadow`: the focus ring is a shadow too and the two have to stack.
- A film script on a cold dev page: wait for the first reaction before trusting "nothing happened".
- Drawing order in 3D is "who can hide whom", not distance of centres.

## Film

```bash
node .claude/skills/rivet-component-design/scripts/film.mjs <url or file> --stage "#lock" --do "click:#lock button" --out strip.png
```

- `--do`: `click:<selector>`, `key:<Key>`, `drag:<selector>:<dx>,<dy>` or `js:<expression>`. `--before` takes the same, several steps separated by ` ;; `, and runs first, then `--settle 1500` ms pass: raise it when a demo waits on timers, for example to film a card closing.
- Pictures all alike: code that is loaded on the first press never arrives while the clock of the film stands. Press once in `--before`, or record in real time (`Page.startScreencast`).
- An element with `anchor-name` that is transformed makes Chrome lay out the page in every frame: take the name off while it moves.
- `--at 0,50,100,150,200,300,450` moments in ms, `--width 390`, `--theme both`, `--reduced`, `--wait 800` before the start.
- `--turn 120:<action>`: a second action at 120 ms, for "interrupted halfway".
- Rows are light and dark, columns are exact moments: timers, frames, CSS and browser animations all stand still for each picture. It prints page errors and frames per second one second after the end.
- A part inside something that can be hidden never gets `visibility: visible`: it shows through its hidden parent. Clear the property (`""`) instead. Check: close it, change every option, ask each child `checkVisibility()` while things move.
