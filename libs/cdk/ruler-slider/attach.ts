import { attachDrag, clamp, resist, tick } from "../gestures/index.tsx";
import type { DragEnd, SpringOptions } from "../gestures/index.tsx";
import { createRulerNumber } from "./number.ts";
import { rulerIndex, rulerSteps, rulerValue } from "./scale.ts";
import { createTape, REACH } from "./tape.ts";
import type { RulerSliderController, RulerSliderOptions } from "./types.ts";

/** How far a flick carries: the way of this many seconds at the speed it had. */
const CARRY = 0.32;
/** How far the ruler gives way beyond its ends at most, in pixels. */
const GIVE = 90;
/** The spring of a glide to a mark in the middle, slow like a wheel that runs out. */
const GLIDE = { stiffness: 36, damping: 11.5 };
/** The spring of a glide that comes to an end of the ruler. */
const STOP = { stiffness: 120, damping: 20 };

/** What moves the ruler. `show`: a value from outside, there is nothing to report. */
type Mover = "finger" | "glide" | "keys" | "show";

const controllers = new WeakMap<HTMLElement, RulerSliderController>();

/** Makes a ruler move under its needle, by finger, by key and from outside. It always comes to rest on a mark. */
export function attachRulerSlider(root: HTMLElement, options: RulerSliderOptions): RulerSliderController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const scale = root.querySelector<HTMLElement>("[data-ruler-scale]")!;
  const input = root.querySelector<HTMLInputElement>("[data-ruler-input]")!;
  const view = root.ownerDocument.defaultView!;

  let index = rulerIndex(input.valueAsNumber, options);
  let mover: Mover | undefined;
  /** Where the ruler was when the finger began to move it. */
  let start = 0;
  /** The finger landed on a ruler that was moving, and stopped it. */
  let isCaught = false;

  /** The mark nearest to a place in pixels. */
  const nearest = (value: number): number => clamp(Math.round(value / tape.gap), 0, rulerSteps(options));
  /** Follows the needle: turns the digits, and reports a mark that passes under a finger or in a glide. */
  const follow = (value: number): void => {
    if (mover) number.show(value / tape.gap);
    // With a key, and from outside, the value is there first and the ruler follows.
    if (mover !== "finger" && mover !== "glide") return;
    const next = nearest(value);
    if (next === index) return;
    index = next;
    write();
    if (!options.isSilent) tick(4);
    options.onChange?.(rulerValue(index, options));
  };
  const number = createRulerNumber(root, options);
  const tape = createTape(root, options, index, follow);
  const { place } = tape;

  /** Writes the value into the input, for the form and for screen readers. */
  const write = (): void => {
    const value = rulerValue(index, options);
    input.value = String(value);
    input.setAttribute("aria-valuetext", (options.valueText ?? options.formatValue)(value));
  };
  /** The ruler begins to move. */
  const begin = (next: Mover): void => {
    mover = next;
    number.find();
    tape.measure();
    root.setAttribute("data-active", "");
  };
  /** The ruler has stopped on a mark: tidies up, and reports it. */
  const rest = (): void => {
    const last = mover;
    mover = undefined;
    root.removeAttribute("data-active");
    number.rest();
    if (last && last !== "show") options.onChangeEnd?.(rulerValue(index, options));
  };
  /** Moves to a mark with a spring. */
  const goTo = (mark: number, spring: SpringOptions = {}): void => {
    const target = mark * tape.gap;
    const way = target - place.get();
    // From far away only the last bit of the way is shown.
    const far = 2 * REACH;
    if (Math.abs(way) > far && spring.velocity === undefined) place.set(target - Math.sign(way) * far);
    // A spring at its end goes a little too far.
    tape.cover(Math.min(place.get(), target), Math.max(place.get(), target));
    place.to(target, { ...spring, onRest: rest });
  };
  /** Lets the ruler glide on at the speed it has, in pixels per second. */
  const release = (velocity: number): void => {
    mover = "glide";
    const mark = nearest(place.get() + velocity * CARRY);
    const isAtEnd = mark === 0 || mark === rulerSteps(options);
    goTo(mark, { velocity, ...(isAtEnd ? STOP : GLIDE) });
  };

  /** A finger on a gliding ruler stops it. If it then does nothing else, the ruler still has to come to a mark. */
  const settle = (): void => {
    if (isCaught && mover !== "finger") release(0);
    view.removeEventListener("pointerup", settle);
    view.removeEventListener("pointercancel", settle);
  };
  /** Stops a ruler that glides, and waits for the finger to go. */
  const hold = (): void => {
    mover = "glide";
    // Written, not only stopped: the number has to say what lies under the needle.
    place.set(place.get());
    view.addEventListener("pointerup", settle);
    view.addEventListener("pointercancel", settle);
  };
  /** Follows the finger, and gives way less and less beyond the ends. */
  const move = (distance: number): void => {
    const value = start - tape.sign * distance;
    const end = rulerSteps(options) * tape.gap;
    const inside = clamp(value, 0, end);
    const held = inside + resist(value - inside, GIVE);
    tape.cover(held, held);
    place.set(held);
  };
  /** The finger let go: the ruler glides on, or goes back when the system took the finger away. */
  const letGo = ({ vx, isCancelled }: DragEnd, event?: PointerEvent): void => {
    if (isCancelled) {
      mover = "glide";
      return goTo(nearest(start));
    }
    release(-tape.sign * vx);
    focusByMouse(event);
  };
  /** A press on the ruler brings that place under the needle. */
  const tap = (event: PointerEvent): void => {
    focusByMouse(event);
    if (isCaught) return;
    const box = scale.getBoundingClientRect();
    begin("glide");
    goTo(nearest(place.get() + tape.sign * (event.clientX - box.left - box.width / 2)));
  };
  /** The keys work after a click. A finger needs no focus, and would show the ring of it. */
  const focusByMouse = (event?: PointerEvent): void => {
    if (event?.pointerType === "mouse") input.focus({ preventScroll: true });
  };
  const drag = attachDrag(scale, {
    axis: "x",
    canStart(event) {
      // The handler of the page may sit further out.
      if (options.isDisabled || !scale.contains(event.target as Node)) return false;
      isCaught = place.isMoving;
      if (isCaught) hold();
      return true;
    },
    onStart() {
      begin("finger");
      start = place.get();
      tape.cover(start, start);
    },
    onMove: ({ x }) => move(x),
    onEnd: letGo,
    onTap: tap,
  });

  /** Moves to the value a key or a screen reader has given the input, and reports it at once. */
  const readInput = (): void => {
    const next = rulerIndex(input.valueAsNumber, options);
    if (next === index && !mover) return;
    begin("keys");
    if (next !== index) {
      index = next;
      write();
      options.onChange?.(rulerValue(index, options));
    }
    goTo(next);
  };
  /** The form was reset. The browser gives the input its first value after this event. */
  const reset = (event: Event): void => {
    if (event.target === input.form) setTimeout(readInput);
  };
  root.ownerDocument.addEventListener("reset", reset);

  const self: RulerSliderController = {
    get value() {
      return rulerValue(index, options);
    },
    press: drag.press,
    cancel: drag.cancel,
    show(value) {
      const next = rulerIndex(value, options);
      if ((mover && mover !== "show") || (next === index && !mover)) return;
      begin("show");
      index = next;
      write();
      goTo(next);
    },
    input: readInput,
    refresh() {
      const value = input.valueAsNumber;
      place.stop();
      mover = undefined;
      number.find();
      tape.measure();
      index = rulerIndex(value, options);
      const at = index * tape.gap;
      place.set(at);
      tape.cover(at, at, true);
      write();
      rest();
      number.write(index);
    },
    destroy() {
      drag.destroy();
      settle();
      place.stop();
      mover = undefined;
      rest();
      root.ownerDocument.removeEventListener("reset", reset);
      controllers.delete(root);
    },
  };
  tape.measure();
  place.set(index * tape.gap);
  controllers.set(root, self);
  return self;
}
