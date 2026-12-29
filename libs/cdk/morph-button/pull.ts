import { attachDrag, clamp, reducesMotion, samplesDuration, springSamples } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";
import type { MorphParts } from "./parts.ts";

/** What the pull has to know, and what it causes. */
interface PullOptions {
  /** Tells whether the card is open and may be pulled. */
  canStart: () => boolean;
  /** How small the card may look: the share of it the button has. */
  smallest: () => number;
  /** Let go far or fast enough. `false`: it has to come back. */
  onRelease: () => unknown;
}

/** Where a pull ended, for the flight that takes over. */
export interface Pulled {
  /** Pixels down, negative for upwards. */
  y: number;
  /** Scale of the card at that place. */
  zoom: number;
  /** Speed of the finger, in pixels per second. */
  speed: number;
}

/** A pull on the card, which hands its place to the next change. */
export interface Pull extends Gesture {
  /** Ends the pull and says where it was. */
  take(): Pulled;
}

/** How the card is drawn at one distance from its place. */
interface PullPose {
  /** Place and scale, for the element around the shape. */
  transform: string;
  /** Opacity of what is in the card. */
  opacity: number;
  /** The scale again, as a number. */
  zoom: number;
}

const AT_REST: Pulled = { y: 0, zoom: 1, speed: 0 };
const COME_BACK = { stiffness: 340, damping: 28 };
/** From here on the pull does not make it smaller, in pixels. */
const REACH = 150;
/** Part of `REACH` after which letting go closes. */
const FAR = 0.45;
/** Pixels per second that close from anywhere. */
const FAST = 500;

/**
 * The card goes with the finger, up or down, and gets smaller towards the button. Only transform and opacity change, so nothing is laid
 * out. The place around the shape takes the motion: a flight of the shape can go on under it.
 */
export function attachPull({ shape, place, card }: MorphParts, options: PullOptions): Pull {
  let now = AT_REST;
  let grabbedAt = 0;
  let smallest = 1;
  let back: Animation[] = [];

  /** Works out how the card looks `y` pixels from its place. */
  const poseAt = (y: number): PullPose => {
    const share = clamp(Math.abs(y) / REACH, 0, 1);
    const zoom = 1 - (1 - smallest) * 0.6 * share;
    const transform = `translateY(${y.toFixed(2)}px) scale(${zoom.toFixed(4)})`;
    return { transform, opacity: clamp(1 - 1.1 * share, 0, 1), zoom };
  };

  /** Puts the card back at once and takes all styles away. */
  const clear = (): void => {
    for (const animation of back) animation.cancel();
    back = [];
    now = AT_REST;
    place.style.transform = place.style.transformOrigin = card.style.opacity = "";
  };

  /** Draws the card where the finger is. */
  const follow = (y: number): void => {
    const { transform, opacity, zoom } = poseAt(y);
    now = { y, zoom, speed: 0 };
    place.style.transform = transform;
    card.style.opacity = `${opacity}`;
  };

  /** Lets the card swing back into its place. */
  const comeBack = (velocity: number): void => {
    const { y } = now;
    clear();
    if (reducesMotion() || typeof place.animate !== "function") return;
    const samples = springSamples(y, 0, { velocity, ...COME_BACK });
    const duration = samplesDuration(samples);
    const poses = samples.map(poseAt);
    const transformOrigin = middleOfShape();
    const moves = poses.map(({ transform }) => ({ transform, transformOrigin }));
    const fades = poses.map(({ opacity }) => ({ opacity }));
    back = [place.animate(moves, { duration }), card.animate(fades, { duration })];
  };

  /** The point the card gets smaller towards: its own middle, not that of the place around it. */
  const middleOfShape = (): string => {
    const around = place.getBoundingClientRect();
    const box = shape.getBoundingClientRect();
    return `${box.left + box.width / 2 - around.left}px ${box.top + box.height / 2 - around.top}px`;
  };

  /** Reads where the card is drawn on its way back. */
  const drawnMatrix = (): DOMMatrixReadOnly => new DOMMatrixReadOnly(getComputedStyle(place).transform);

  const drag = attachDrag(shape, {
    axis: "y",
    canStart: (event) => options.canStart() && !isInScroller(event.target, shape),
    onStart() {
      grabbedAt = back.length ? drawnMatrix().m42 : 0;
      clear();
      smallest = options.smallest();
      place.style.transformOrigin = middleOfShape();
      follow(grabbedAt);
    },
    onMove({ y }) {
      // The card may have closed under the finger, by a key or by the app.
      if (options.canStart()) follow(grabbedAt + y);
    },
    onEnd({ vy, isCancelled }) {
      if (!options.canStart()) return;
      now = { ...now, speed: vy };
      const isAway = Math.sign(vy) === Math.sign(now.y);
      const isFast = Math.abs(vy) > FAST;
      const isFar = Math.abs(now.y) > REACH * FAR;
      const closes = !isCancelled && (isFast ? isAway : isFar);
      if (!closes || options.onRelease() === false) comeBack(vy);
    },
  });

  const pull: Pull = {
    press: drag.press,
    cancel: drag.cancel,
    take() {
      if (back.length) {
        const matrix = drawnMatrix();
        now = { y: matrix.m42, zoom: matrix.a, speed: 0 };
      }
      const last = now;
      clear();
      return last;
    },
    destroy() {
      drag.destroy();
      clear();
    },
  };
  return pull;
}

/** Tells whether something between the target and `end` scrolls: it keeps its touches. */
function isInScroller(target: EventTarget | null, end: Element): boolean {
  let element = target as Element | null;
  while (element && element !== end) {
    if (canScroll(element)) return true;
    element = element.parentElement;
  }
  return false;
}

/** Tells whether an element has more in it than it shows, and lets people scroll there. */
const canScroll = (element: Element): boolean =>
  element.scrollHeight > element.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(element).overflowY);
