// Stars that fill one after the other and hop. Spec: docs/design/specs/2026-12-24-numbers-design.md.
// The page fills them by itself (radios and CSS). This only plays the way there, so a rating works without it, and a page that wakes up
// with this very press shows the stars filled already and lets them hop.
import { attachDrag, directionOf, isInView, reducesMotion, springSamples, springValue, type Gesture, type SpringValue } from "@rivetjs/cdk/gestures";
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

const itemsOf = (root: Element): HTMLElement[] => [...root.querySelectorAll<HTMLElement>("[data-slot=rating-item]")];

const springs = new WeakMap<Element, SpringValue>();

/** The window over the filled star and the star in it move against each other. */
function fillOf(item: HTMLElement, from: number, way: number): SpringValue | undefined {
  const known = springs.get(item);
  if (known?.isMoving) return known;
  const outer = item.querySelector<HTMLElement>("[data-slot=rating-window]");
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

/** `isHeld`: a finger is on the stars, so nothing waits. */
export function playStars(root: HTMLElement, from: number, to: number, isHeld = false): void {
  if (from === to || reducesMotion() || !isInView(root)) return;
  const items = itemsOf(root);
  const isMore = to > from;
  const [low, high] = isMore ? [from, to] : [to, from];
  const outer = items[low]?.querySelector("[data-slot=rating-window]");
  const isFresh = !!outer?.getAnimations?.().some((animation) => Number(animation.currentTime ?? 0) < JUST_NOW);
  const way = directionOf(root);
  // An item is larger than its star under a finger. The hop is as high as the star says.
  const star = items[0]?.querySelector("[data-slot=rating-window]");
  const share = star ? star.clientHeight / (items[0]!.offsetHeight || 1) : 1;
  for (let i = low; i < high; i++) {
    const item = items[i];
    if (!item) break;
    const wait = isHeld ? 0 : isMore ? (i - low) * FILL_APART : (high - 1 - i) * DRAIN_APART;
    if (isFresh) {
      const spring = fillOf(item, isMore ? 0 : 100, way);
      const target = isMore ? 100 : 0;
      if (spring) {
        const start = spring.get();
        const samples = springSamples(start, target, { velocity: spring.velocity(), ...(isMore ? FILL : DRAIN) });
        spring.to(target, {
          samples: [...Array<number>(Math.round(wait * 0.06)).fill(start), ...samples],
          onRest() {
            for (const part of [
              item.querySelector<HTMLElement>("[data-slot=rating-window]")!,
              item.querySelector<HTMLElement>("[data-slot=rating-window] > *")!,
            ])
              part.style.removeProperty("translate");
          },
        });
      }
    }
    if (isMore) hop(item, { ...HOP, height: HOP.height * share, wait });
  }
}

/** A finger that slides over the stars. The page is told once, when it lifts. */
export function slideStars(root: HTMLElement, valueOf: () => number): Gesture {
  let before = 0;
  let now = 0;
  const radios = (): HTMLInputElement[] => [...root.querySelectorAll<HTMLInputElement>("input[type=radio]")];
  const show = (value: number, isHeld: boolean): void => {
    if (value === now) return;
    radios().forEach((radio, i) => (radio.checked = i + 1 === value));
    playStars(root, now, value, isHeld);
    now = value;
  };
  return attachDrag(root, {
    axis: "x",
    threshold: 7,
    onStart() {
      before = now = valueOf();
      root.setAttribute("data-dragging", "true");
    },
    onMove(_, event) {
      const items = itemsOf(root).map((item) => item.getBoundingClientRect());
      const isRtl = directionOf(root) < 0;
      const passed = items.filter((box) => (isRtl ? event.clientX < box.right : event.clientX > box.left)).length;
      show(Math.max(1, passed), true);
    },
    onEnd({ isCancelled }) {
      if (isCancelled) show(before, false);
      else if (now !== before) radios()[now - 1]?.dispatchEvent(new Event("change", { bubbles: true }));
      root.removeAttribute("data-dragging");
    },
  });
}
