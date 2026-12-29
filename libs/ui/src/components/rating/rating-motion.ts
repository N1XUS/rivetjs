import { directionOf, isInView, reducesMotion, springSamples, springValue } from "@rivetjs/cdk/gestures";
import type { SpringValue } from "@rivetjs/cdk/gestures";

import { hop } from "../../utils/hop.ts";

/** Milliseconds from one star to the next. */
const FILL_APART = 45;
const DRAIN_APART = 30;
const HOP = { height: 0.25, scale: 1.22, duration: 380 };
/** Springs without a swing. */
const FILL = { stiffness: 1156, damping: 68 };
const DRAIN = { stiffness: 900, damping: 60 };
/** What CSS has begun to fill longer ago than this was seen already. */
const JUST_NOW = 50;
/** Samples of a spring in one millisecond. */
const SAMPLES_PER_MS = 0.06;

/** How one star gets full or empty. */
interface StarMove {
  /** Whether the star fills, instead of getting empty. */
  isMore: boolean;
  /** Milliseconds until it begins, so that the stars go one after the other. */
  wait: number;
  /** 1 from left to right, -1 from right to left. */
  way: number;
}

const springs = new WeakMap<Element, SpringValue>();

/** Lists the stars of a rating, the first one first. */
export const itemsOf = (root: Element): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>("[data-slot=rating-item]"),
];

/** Finds the window over the filled star; an app that draws its own stars has none. */
const windowOf = (item: Element | undefined): HTMLElement | null | undefined =>
  item?.querySelector<HTMLElement>("[data-slot=rating-window]");

/**
 * Plays the way from one value to another. The page fills the stars by itself (radios and CSS), so a rating works without it.
 * `isHeld`: a finger is on the stars, so nothing waits.
 */
export function playStars(root: HTMLElement, from: number, to: number, isHeld = false): void {
  if (from === to || reducesMotion() || !isInView(root)) return;
  const items = itemsOf(root);
  const isMore = to > from;
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const isFresh = hasJustBegun(items[low]);
  const way = directionOf(root);
  const height = HOP.height * starShareOf(items[0]);
  for (let i = low; i < high; i++) {
    const item = items[i];
    if (!item) return;
    const inOrder = isMore ? (i - low) * FILL_APART : (high - 1 - i) * DRAIN_APART;
    const wait = isHeld ? 0 : inOrder;
    if (isFresh) moveFill(item, { isMore, wait, way });
    if (isMore) hop(item, { ...HOP, height, wait });
  }
}

/** Tells whether CSS begins to fill a star right now. A page that wakes up with this very press shows it filled already. */
const hasJustBegun = (item: Element | undefined): boolean =>
  !!windowOf(item)
    ?.getAnimations?.()
    .some((animation) => Number(animation.currentTime ?? 0) < JUST_NOW);

/** Compares a star with its item, which is larger under a finger: the hop is as high as the star says. */
function starShareOf(item: HTMLElement | undefined): number {
  const star = windowOf(item);
  return star ? star.clientHeight / (item!.offsetHeight || 1) : 1;
}

/** Fills or empties one star with a spring, from where it stands now. */
function moveFill(item: HTMLElement, { isMore, wait, way }: StarMove): void {
  const target = isMore ? 100 : 0;
  const spring = springOf(item, 100 - target, way);
  if (!spring) return;
  const start = spring.get();
  const stillness = Array<number>(Math.round(wait * SAMPLES_PER_MS)).fill(start);
  const samples = springSamples(start, target, {
    velocity: spring.velocity(),
    ...(isMore ? FILL : DRAIN),
  });
  spring.to(target, {
    samples: [...stillness, ...samples],
    // From here on CSS holds the star.
    onRest() {
      const outer = windowOf(item);
      for (const part of [outer, outer?.firstElementChild as HTMLElement | null | undefined])
        part?.style.removeProperty("translate");
    },
  });
}

/** Gets the spring of a star: the one that moves, or a new one. The window and the star in it move against each other. */
function springOf(item: HTMLElement, from: number, way: number): SpringValue | undefined {
  const known = springs.get(item);
  if (known?.isMoving) return known;
  const outer = windowOf(item);
  const inner = outer?.firstElementChild as HTMLElement | null | undefined;
  if (!outer || !inner) return undefined;
  const spring = springValue(from, {
    pose: (value) => [
      [outer, { translate: `${(value - 100) * way}%` }],
      [inner, { translate: `${(100 - value) * way}%` }],
    ],
  });
  springs.set(item, spring);
  return spring;
}
