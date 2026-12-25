// The card goes with the finger, up or down, and gets smaller towards the button. Only transform and opacity change while a finger is
// down, so nothing is laid out.
import { attachDrag, clamp, reducesMotion, springSamples } from "../gestures/index.tsx";
import type { Gesture } from "../gestures/index.tsx";

export interface PullOptions {
  shape: HTMLElement;
  /** Holds the shape and nothing else that is seen: it takes the motion, so that a flight of the shape can go on under it. */
  place: HTMLElement;
  card: HTMLElement;
  canStart: () => boolean;
  /** How small the card may look: the share of it the button has. */
  smallest: () => number;
  /** Let go far or fast enough. `false`: it has to come back. */
  onRelease: () => unknown;
}

/** Where a pull ended, for the flight that takes over. */
export interface Pulled {
  y: number;
  zoom: number;
  /** Pixels per second. */
  speed: number;
}

export interface Pull extends Gesture {
  /** Ends the pull and says where it was. */
  take(): Pulled;
}

/** From here on the pull does not make it smaller. */
const REACH = 150;
/** Part of `REACH` after which letting go closes. */
const FAR = 0.45;
/** Pixels per second that close from anywhere. */
const FAST = 500;

/** A part of the card that scrolls keeps its touches. */
const scrolls = (target: EventTarget | null, end: Element): boolean => {
  for (let node = target as Element | null; node && node !== end; node = node.parentElement)
    if (node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY)) return true;
  return false;
};

export function attachPull({ shape, place, card, canStart, smallest, onRelease }: PullOptions): Pull {
  let now: Pulled = { y: 0, zoom: 1, speed: 0 };
  let start = 0;
  let floor = 1;
  let back: Animation[] = [];

  const pose = (y: number): { transform: string; opacity: number; zoom: number } => {
    const share = clamp(Math.abs(y) / REACH, 0, 1);
    const zoom = 1 - (1 - floor) * 0.6 * share;
    return { transform: `translateY(${y.toFixed(2)}px) scale(${zoom.toFixed(4)})`, opacity: clamp(1 - 1.1 * share, 0, 1), zoom };
  };
  const stop = (): void => {
    for (const animation of back) animation.cancel();
    back = [];
  };
  const clear = (): void => {
    stop();
    now = { y: 0, zoom: 1, speed: 0 };
    place.style.transform = place.style.transformOrigin = card.style.opacity = "";
  };
  const follow = (y: number): void => {
    const { transform, opacity, zoom } = pose(y);
    now = { y, zoom, speed: 0 };
    place.style.transform = transform;
    card.style.opacity = `${opacity}`;
  };
  const comeBack = (speed: number): void => {
    const { y } = now;
    clear();
    if (reducesMotion() || typeof place.animate !== "function") return;
    const poses = springSamples(y, 0, { velocity: speed, stiffness: 340, damping: 28 }).map(pose);
    const duration = ((poses.length - 1) * 1000) / 60;
    // The origin is the middle of the card, not of the place.
    const origin = originOf();
    back = [
      place.animate(
        poses.map(({ transform }) => ({ transform, transformOrigin: origin })),
        { duration },
      ),
      card.animate(
        poses.map(({ opacity }) => ({ opacity })),
        { duration },
      ),
    ];
  };
  const originOf = (): string => {
    const zero = place.getBoundingClientRect();
    const box = shape.getBoundingClientRect();
    return `${box.left + box.width / 2 - zero.left}px ${box.top + box.height / 2 - zero.top}px`;
  };

  const drag = attachDrag(shape, {
    axis: "y",
    canStart: (event) => canStart() && !scrolls(event.target, shape),
    onStart() {
      // Caught on its way back.
      const y = back.length ? new DOMMatrixReadOnly(getComputedStyle(place).transform).m42 : 0;
      clear();
      floor = smallest();
      place.style.transformOrigin = originOf();
      start = y;
      follow(y);
    },
    onMove: ({ y }) => follow(start + y),
    onEnd({ vy, isCancelled }) {
      now.speed = vy;
      const isFar = Math.abs(now.y) > REACH * FAR;
      const isFast = Math.abs(vy) > FAST && Math.sign(vy) === Math.sign(now.y);
      const isBack = Math.abs(vy) > FAST && !isFast;
      if (isCancelled || !(isFast || (isFar && !isBack)) || onRelease() === false) comeBack(vy);
    },
  });
  return {
    press: drag.press,
    cancel: drag.cancel,
    take() {
      if (back.length) {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(place).transform);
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
}
