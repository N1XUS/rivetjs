---
title: Gestures
description: "Drags locked to an axis, holds, and springs that run off the main thread: the base of the touch components."
template: guide
status: experimental
related: [foundations/swipe-actions, foundations/hold-menu, foundations/scenes, foundations/swipe-back]
---

Use this module to build a gesture of your own. The ready-made ones, such as [swipe actions](/foundations/swipe-actions/) or [swipe back](/foundations/swipe-back/), are built on it.

## Import and example

A card you can pull aside. It follows the finger, and a spring takes it back.

```ts check
import { attachDrag, springValue } from "@rivetjs/cdk/gestures";

export function attachCard(card: HTMLElement) {
  const x = springValue(0, { pose: (value) => [[card, { transform: `translate3d(${value}px, 0, 0)` }]] });
  let from = 0;
  return attachDrag(card, {
    axis: "x",
    onStart: () => {
      from = x.get();
      x.stop();
    },
    onMove: (delta) => x.set(from + delta.x),
    onEnd: (end) => x.to(0, { velocity: end.vx }),
  });
}
```

Give the element `touch-action: pan-y` in CSS for a horizontal drag (`pan-x` for a vertical one). It keeps the page still on the very first touch, before any script has loaded.

## Two halves of a gesture

- **The finger is down.** `set` writes the styles of your `pose` at once. Move with `transform` and `opacity` only: everything else makes the browser lay the page out again on every frame.
- **The finger is gone.** `to` computes the whole spring up front and hands it to the browser as keyframes. They play off the main thread, at the full rate of the display, also while your app is busy.

The value is known at any moment, so a finger can catch a flying element, and the next spring takes over its speed.

## springValue

`springValue(initial, options)` returns a value with `get`, `set`, `to`, `stop`, `at`, `velocity` and `isMoving`.

| Option       | Default | Behavior                                                                                                                                      |
| ------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `pose`       | -       | `(value, ms) => [[element, styles]]`. Written while you `set`, played as keyframes after `to`. Return the same elements for every value.      |
| `draw`       | -       | Called with each value you `set` and the last one. Without `pose` it is called on every frame, for things keyframes cannot say, such as text. |
| `follow`     | -       | Called with every value, also while keyframes play. It needs the main thread, so give it only when something outside has to know.             |
| `precision`  | `1`     | Smaller differences do not matter. `1` for pixels, `0.01` for a share of 0 to 1.                                                              |
| `isTogether` | `false` | For a pose with more than `transform` and `opacity`, such as `clip-path`. Without it Safari plays the transforms a little ahead of the rest.  |

`to(target, { velocity, stiffness = 320, damping = 32, samples, onRest })`. A damping below `2 * √stiffness` swings past the target. With reduced motion the value jumps.

`springSamples` and `springCurve` give you the samples for keyframes of your own, and `samplesDuration` how long they play. `waitFirst(frames, duration, wait)` returns the arguments of `animate()` for frames that start later. The wait is in the keyframes, not in `delay`: Safari starts a delayed animation late when the page is busy. `animateAfter(element, wait, frames, { duration, easing })` does both steps and starts the animation. A way that is not a spring, such as friction after a flick, goes into `to` as `samples`: 60 values a second, the last one is the target.

## attachDrag

| Option                                 | Default | Behavior                                                                                                |
| -------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------- |
| `axis`                                 | -       | Only movement along `"x"` or `"y"` starts the drag. The page keeps the other one.                       |
| `threshold`                            | `6`     | Pixels before a press becomes a drag.                                                                   |
| `countsWay`                            | `false` | Counts what the hand covered beyond the threshold, for things that stay under it.                      |
| `canStart(event)`                      | -       | Return `false` to refuse a press.                                                                       |
| `canDrag(dx, dy)`                      | -       | Return `false` to refuse a direction, for example up at the top of a list. The page scrolls then.       |
| `onStart`, `onMove(delta)`             | -       | The distance is counted from where the drag started, so nothing jumps.                                  |
| `onEnd({ x, y, vx, vy, isCancelled })` | -       | Speeds in pixels per second. After `isCancelled` go back: a call came in or the system took the finger. |
| `onTap(event, target)`                 | -       | Pressed and released without a drag.                                                                    |

The click after a drag is swallowed. Presses on text fields are left alone.

## attachHold

| Option                                                               | Default | Behavior                                                   |
| -------------------------------------------------------------------- | ------- | ---------------------------------------------------------- |
| `delay`                                                              | `340`   | How long the finger rests, in ms.                          |
| `slack`                                                              | `8`     | How far it may tremble meanwhile.                          |
| `onPress`, `onAbandon`                                               | -       | The finger is down; it left or moved on too early.         |
| `onHold`                                                             | -       | It rested long enough. From here the page does not scroll. |
| `onMove(event, hasMoved)`, `onEnd(event, { hasMoved, isCancelled })` | -       | Sliding to a choice without letting go.                    |

## attachWheelPull

A wheel or a trackpad that pulls a list down. What a turn of the wheel does is decided when it begins: a scrolled list scrolls, also when it reaches its top on the way, and only a new turn at the top pulls. The rest of a trackpad's momentum after a pull is ignored.

| Option                | Behavior                                                                                         |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `canPull(event)`      | Asked when a turn begins. Return `true` when everything under the pointer is at its top.         |
| `onPull(way, isStep)` | How far it is pulled, in pixels of a finger. `isStep` is a notch of a mouse wheel: use a spring. |
| `onEnd()`             | The fingers left, or the wheel stopped.                                                          |

It returns a function that removes the listener.

## glide

`glide(elements, change)` runs `change` and lets the elements slide up or down to their new places. Use it for rows around one that grows, shrinks or leaves. The layout changes at once, the way there is a spring off the main thread, and a second change on the way keeps the speed.

```ts check
import { glide } from "@rivetjs/cdk/gestures";

export function removeRow(row: HTMLElement) {
  const others = [...row.parentElement!.children].filter((each): each is HTMLElement => each !== row);
  glide(others, () => row.remove());
}
```

What comes after the list would still jump. Pass the list itself, `glide(others, change, { list })`, and its bottom margin takes up the difference and runs out. That part is layout, so keep it for one-off changes like this one.

An element with a `transform` of its own, such as a button that is held, keeps it: it is moved by `translate` then. `endGlide(elements)` puts them in place at once.

## reshaper

`reshaper(root, parts)` is for something that takes another place and another size: a tile that grows into a panel, a row that makes room for one. `run(change)` changes the layout at once and lets everything go there from where it was. Nothing is stretched: a surface is cut to its size on the way, and only words that get larger are scaled. Run it again on the way and it turns round, from the place and at the speed it has.

```ts check
import { reshaper } from "@rivetjs/cdk/gestures";

export function panelOf(root: HTMLElement, tile: HTMLElement) {
  const shape = reshaper(root, () => ({
    surfaces: [tile],
    slides: tile.querySelectorAll<HTMLElement>("[data-slide]"),
    scales: tile.querySelectorAll<HTMLElement>("h3"),
  }));
  return (isOpen: boolean) => shape.run(() => tile.toggleAttribute("data-open", isOpen));
}
```

| Part       | What happens to it                                                                                           |
| ---------- | ------------------------------------------------------------------------------------------------------------ |
| `surfaces` | Cut from the old rectangle to the new one, corners included                                                  |
| `slides`   | Move with their first corner                                                                                 |
| `scales`   | Move, and are scaled from the old height to the new one. Change font size and line height by the same factor |
| `feet`     | Go up and down with the lower edge of their box: what stands on the floor                                    |
| `stays`    | Keep the place and size they had, for what fades on a surface that closes                                    |

- `root` is what places are measured in. It must not move itself.
- A box that gets smaller has to be seen outside of its layout for a moment. `--reshape-top`, `-right`, `-bottom` and `-left` on it say how far. Put the color on an element behind the content with `inset: calc(-1 * var(--reshape-top, 0px)) …`.
- `slides`, `scales`, `feet` and `stays` must not lie in one another, and must not have a `transform` of their own.

## The first touch of a page

Rivet pages run no code before they are used. Two things make the first touch count:

- Attach in a `pointerdown` handler and hand the event over: `gesture.press(event)`. An event is taken once, so calling it from two places is fine. When the press has already moved or ended by then, hand those events over too: `drag.follow(event)`.
- Attach in a client effect with `when: "interaction"` as well. iOS ignores a `touchmove` listener that is added after the touch began, so a hold on a cold page may lose the finger there. Keep what a cancelled hold opened open, and let people tap.

## Small parts

| Function                      | Behavior                                                                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `claimTouch(element, isMine)` | Keeps the page from scrolling while `isMine(dx, dy, event)` is true.                                                            |
| `controlIn(target, within)`   | The control inside `within` that an event is for, or `null`. Ask it in `canStart`, so a button in your content keeps its press. |
| `usesArrows(target)`          | True for a text field, a slider, a list. Leave the arrow keys to them when you listen further out.                              |
| `ownPart(root, kind, part)`   | The first `part` of this component, not of another one of the same `kind` in its content. `ownParts` answers all of them.       |
| `cloneWithoutIds(element)`    | A copy for the eye while something moves. No id is in the page twice.                                                           |
| `holdTouch(press, isMine)`    | The same for one touch, called in its `pointerdown`. In Chrome the element also needs `touch-action`, or `reserveTouch`.        |
| `reserveTouch(element)`       | Call it once on an element that scrolls the page until a gesture begins, such as a button that can be held.                     |
| `swallowClick(element)`       | `arm()` stops the next click; `disarm()` lets it through.                                                                       |
| `resist(distance, limit)`     | Rubber band: moves less and less, never past `limit`.                                                                           |
| `tick(ms)`                    | A short vibration where the browser has it. Safari on iOS does not.                                                             |
| `usesPointer(document)`       | The last input was a pointer, not a key.                                                                                        |
| `reducesMotion()`             | The setting at this moment.                                                                                                     |
| `setText(element, text)`      | Other words in the same text node: cheap on every frame of a drag.                                                              |
| `directionOf(element)`        | `1` left to right, `-1` right to left.                                                                                          |

## Accessibility

- A gesture is never the only way. Add a button or a key that does the same.
- Reduced motion takes the springs away, not the gesture.
