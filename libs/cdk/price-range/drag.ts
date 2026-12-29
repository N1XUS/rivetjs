import { attachDrag, clamp, directionOf, tick } from "../gestures/index.tsx";
import type { DragOptions, Gesture, Pair } from "../gestures/index.tsx";
import { handlePlaces } from "./handles.ts";
import type { PriceModules } from "./modules.ts";
import { END_NAMES } from "./parts.ts";
import type { EndIndex } from "./parts.ts";
import { reachOf, restOf } from "./shelf.ts";
import type { PriceShelf } from "./shelf.ts";

/** A press this close to a handle takes it. */
const NEAR = 26;
/** Past an end a handle gives way a little: this part of the way, and at most so many pixels. */
const GIVE = 0.12;
const MOST_GIVE = 4;
/** How far a handle flies on, in seconds of its speed. */
const THROW = 0.06;
const THROW_BOTH = 0.08;

/** What a finger holds during a drag. */
interface Grip {
  /** One handle, or both when the finger is between them. */
  ends: EndIndex | "both";
  /** Whether it is beside the handles. A tap there sends the nearer one to it. */
  isTrack: boolean;
}

/** Lets a finger or a mouse take a handle, or the whole part between the two. */
export function attachRangeDrag(element: HTMLElement, modules: Omit<PriceModules, "words">): Gesture {
  const { graph, handles, moves, options, parts, space, state } = modules;
  const { ends } = handles;
  const { root, sliders } = graph;
  let grip: Grip = { ends: 0, isTrack: false };
  /** Where the handles were when the drag began, and where they were going. */
  let startsAt = state.goal;
  let startGoal = state.goal;
  /** 1 from left to right, -1 on a page that CSS mirrors. */
  let side = 1;

  /** How much money some pixels are worth. */
  const moneyFor = (pixels: number): number => (pixels / space.width) * (state.shelf.max - state.shelf.min);

  /** The price under the pointer. */
  const priceUnder = (event: PointerEvent): number =>
    state.shelf.min + moneyFor(placeOf(event, graph.plot!, side));

  /** The two steps the handles would rest on. */
  const landing = (from: number, to: number): Pair => {
    const { goal, shelf } = state;
    if (grip.ends === "both") return shiftedRange(startGoal, from, shelf);
    if (grip.ends) return [goal[0], reachOf(1, to, goal[0], shelf)];
    return [reachOf(0, from, goal[1], shelf), goal[1]];
  };

  /** Lets arrow keys go on where a mouse was. A finger needs no focus. */
  const focusSlider = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse") return;
    const quiet = { preventScroll: true, focusVisible: false };
    sliders[grip.ends === 0 ? 0 : 1]!.focus(quiet as FocusOptions);
  };

  /** Where the held ends are after this way, a little past the ends of the scale if need be. */
  const dragged = (by: number): Pair => {
    const { max, min, step } = state.shelf;
    const [from, to] = startsAt;
    const give = moneyFor(MOST_GIVE);
    if (grip.ends === 0) return [soften(from + by, min, Math.max(min, to - step), give), to];
    if (grip.ends === 1) return [from, soften(to + by, Math.min(max, from + step), max, give)];
    const width = to - from;
    const low = soften(from + by, min, max - width, give);
    return [low, low + width];
  };

  const drag: DragOptions = {
    axis: "x",
    canStart(event) {
      if (options.isDisabled) return false;
      side = directionOf(root);
      space.measure();
      const [from, to] = ends.get();
      const { width } = space;
      const places = handlePlaces(handles.shareOf(from) * width, handles.shareOf(to) * width, width);
      grip = gripAt(placeOf(event, graph.plot!, side), places);
      return true;
    },
    onStart(event) {
      const active = root.ownerDocument.activeElement as HTMLElement | null;
      if (active && parts.fields.includes(active as HTMLInputElement)) active.blur();
      ends.stop();
      state.isHeld = true;
      startsAt = ends.get();
      startGoal = state.goal;
      root.setAttribute("data-active", "");
      const held = grip.ends === "both" ? "both" : END_NAMES[grip.ends];
      root.dataset.held = held;
      options.onHold?.(held);
      focusSlider(event);
    },
    onMove({ x }) {
      const [from, to] = dragged(moneyFor(x * side));
      if (grip.ends !== 1) state.isExact[0] = false;
      if (grip.ends !== 0) state.isExact[1] = false;
      const before = state.goal;
      moves.setGoal(...landing(from, to));
      const { goal, shelf } = state;
      const isAtEnd = goal[0] <= shelf.min || goal[1] >= shelf.max;
      if (!options.isSilent && before !== goal && isAtEnd) tick(4);
      ends.set(from, to);
    },
    onEnd({ vx, isCancelled }) {
      state.isHeld = false;
      delete root.dataset.held;
      options.onHold?.(null);
      const speed = moneyFor(vx * side);
      const [from, to] = ends.get();
      const ahead = speed * (grip.ends === "both" ? THROW_BOTH : THROW);
      const goal = isCancelled ? startGoal : landing(from + ahead, to + ahead);
      const velocity: Pair = [grip.ends === 1 ? 0 : speed, grip.ends === 0 ? 0 : speed];
      moves.leave(() => moves.setGoal(...goal), { velocity });
      if (!options.isSilent) tick();
      moves.finish();
    },
    onTap(event) {
      focusSlider(event);
      if (!grip.isTrack || grip.ends === "both") return;
      const price = priceUnder(event);
      const isExact: [boolean, boolean] = [...state.isExact];
      isExact[grip.ends] = false;
      moves.go(landing(price, price), {}, isExact);
    },
  };
  return attachDrag(element, drag);
}

/** How far the pointer is from the lower end of the scale, in pixels. */
function placeOf(event: PointerEvent, plot: HTMLElement, side: number): number {
  const box = plot.getBoundingClientRect();
  return side < 0 ? box.right - event.clientX : event.clientX - box.left;
}

/** Decides what a press at `x` takes, when the handles stand at these places. */
function gripAt(x: number, [first, second]: Pair): Grip {
  const toFirst = Math.abs(x - first);
  const toSecond = Math.abs(x - second);
  if (Math.min(toFirst, toSecond) >= NEAR) {
    const isBetween = x > first && x < second;
    return isBetween ? { ends: "both", isTrack: false } : { ends: x < first ? 0 : 1, isTrack: true };
  }
  // Just as far from both: the one on whose side the finger is.
  if (toFirst === toSecond) return { ends: x < first ? 0 : 1, isTrack: false };
  return { ends: toFirst < toSecond ? 0 : 1, isTrack: false };
}

/** Holds a price between two others, but lets it go past them a little. */
function soften(price: number, low: number, high: number, most: number): number {
  if (price < low) return low - Math.min(most, (low - price) * GIVE);
  if (price > high) return high + Math.min(most, (price - high) * GIVE);
  return price;
}

/** The two prices when the whole part between the handles stands at `from`. It keeps its width. */
function shiftedRange([lower, upper]: Pair, from: number, shelf: PriceShelf): Pair {
  const { max, min, step } = shelf;
  const width = Math.max(step, Math.round((upper - lower) / step) * step);
  const low = clamp(restOf(from, shelf), min, Math.max(min, max - width));
  return [low, Math.min(max, low + width)];
}
