import { pairValue } from "../gestures/index.tsx";
import type { Pair, PairValue, Pose } from "../gestures/index.tsx";
import type { GraphParts } from "./parts.ts";
import type { RangeState } from "./range-state.ts";
import { valueOf } from "./shelf.ts";
import type { PriceRangeValue } from "./shelf.ts";
import type { Space } from "./space.ts";

/** Between the middles of the handles, in pixels: they never cover each other, also when the prices are close. */
const APART = 27;

/** How the handles run: their spring, and the speed of the finger that let go. */
export type RunOptions = Omit<NonNullable<Parameters<PairValue["to"]>[1]>, "onRest">;

/** What the handles need from the picture and the words. */
export interface HandleHooks {
  /** Tells whether the products are drawn one by one, so that nothing has to be cut. */
  isPieces: () => boolean;
  /** Called on every frame of a run, and once more at rest. */
  onFrame: () => void;
}

/** The two handles, on their way or at rest. */
export interface Handles {
  /** The prices where both handles are now, also half way. */
  readonly ends: PairValue;
  /** Whether they run on their own, or are about to. */
  isRunning(): boolean;
  /** The range as the products see it: what a handle shows, not where it flies past. */
  seenValue(): PriceRangeValue;
  /** Where a price stands on the scale, from 0 to 1. */
  shareOf(price: number): number;
  /** Lets both run to the goal. */
  run(options: RunOptions): void;
  /** Writes the places as shares. Nothing is in pixels at rest, so the graph keeps its proportions when the page gets wider. */
  rest(): void;
}

/**
 * Finds where the two handles stand on a scale of `width` pixels, side by side when their prices are close. CSS does the same sum
 * at rest.
 */
export function handlePlaces(from: number, to: number, width: number): Pair {
  const lack = Math.max(0, APART - (to - from));
  const first = Math.max(Math.min(0, from), Math.min(from - lack / 2, Math.max(width, to) - APART));
  return [first, Math.max(to, first + APART)];
}

/** Moves the handles, the colored rail and the border between the grey and the colored picture. */
export function createHandles(
  parts: GraphParts,
  state: RangeState,
  space: Space,
  hooks: HandleHooks,
): Handles {
  const { base, fill, lit, plot, root } = parts;
  const [lower, upper] = parts.handles;

  /** All that moves, for two prices. The color ends exactly at the handles. */
  const poseOf = (from: number, to: number): ReturnType<Pose> => {
    // Something has to carry the run for the numbers.
    if (!plot) return [[root, {}]];
    const { inset, width } = space;
    const [a, b] = [handles.shareOf(from) * width, handles.shareOf(to) * width];
    const [first, second] = handlePlaces(a, b, width);
    const [outside, inside] = hooks.isPieces() ? ["none", "none"] : cutsAt(a, b, space);
    const [left, right] = [Math.max(0, first), Math.max(0, width - second)];
    return [
      [lower!, { transform: `translate3d(${first}px, 0, 0)` }],
      [upper!, { transform: `translate3d(${second}px, 0, 0)` }],
      [fill!, { clipPath: `inset(0px ${right}px 0px ${left}px round ${inset}px)` }],
      [base!, { clipPath: outside }],
      [lit!, { clipPath: inside }],
    ];
  };

  const ends = pairValue(state.goal, {
    precision: () => ((state.shelf.max - state.shelf.min) / space.width) * 0.3,
    // One animation for all: also in Safari the color stays at the handles while the app loads its products.
    isTogether: true,
    pose: poseOf,
    follow: hooks.onFrame,
  });

  const handles: Handles = {
    ends,
    isRunning: () => (ends.isMoving || state.isLeaving) && !state.isHeld,
    seenValue: () => valueOf(...(handles.isRunning() ? ends.get() : state.goal), state.shelf),
    shareOf: (price) => (price - state.shelf.min) / (state.shelf.max - state.shelf.min),
    run(options) {
      root.setAttribute("data-active", "");
      ends.to(state.goal, { ...options, onRest: handles.rest });
    },
    rest() {
      if (state.isHeld) return;
      root.style.setProperty("--price-from", shareText(handles.shareOf(state.goal[0])));
      root.style.setProperty("--price-to", shareText(handles.shareOf(state.goal[1])));
      for (const handle of parts.handles) handle.style.transform = "";
      for (const element of [fill, base, lit]) if (element) element.style.clipPath = "";
      root.removeAttribute("data-active");
      hooks.onFrame();
    },
  };
  return handles;
}

/** Cuts the grey picture to what is outside of the range, and the colored one to what is inside. */
function cutsAt(from: number, to: number, { inset, width }: Space): [outside: string, inside: string] {
  // An open end has the color up to the edge of the graph, past the end of the scale.
  const left = from <= 0 ? -inset : from;
  const right = to >= width ? width + inset : to;
  const [start, end] = [-inset, width + inset];
  return [
    `polygon(${start}px 0px, ${left}px 0px, ${left}px 100%, ${right}px 100%, ${right}px 0px, ` +
      `${end}px 0px, ${end}px 100%, ${start}px 100%)`,
    `inset(-2px ${width - right}px 0px ${left}px)`,
  ];
}

/** Writes a share with five decimals or fewer. */
const shareText = (share: number): string => String(+share.toFixed(5));
