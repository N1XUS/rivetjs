import { clamp, reducesMotion, springValue } from "../gestures/index.tsx";
import type { SpringValue } from "../gestures/index.tsx";
import type { LayerParts, LayerSizes } from "./parts.ts";
import { ARMED } from "./pull-way.ts";
import type { LayeredCardProgress } from "./types.ts";

/** How a spring pulls and brakes. */
interface Spring {
  /** Pull towards the new place. */
  stiffness: number;
  /** Brake of the spring; less of it swings. */
  damping: number;
}

/** The spring that ends like momentum does: critical, and never past its end. */
export const MOMENTUM: Spring = { stiffness: 37.9, damping: 12.3 };
/** Swings a little past the resting place. */
export const SOFT: Spring = { stiffness: 132, damping: 16.6 };
const FIRM: Spring = { stiffness: 132, damping: 23 };

/** What the place of the card depends on, and whom it tells. */
interface CardPlaceOptions {
  /** Tells whether the card belongs away, behind the layer. */
  isBack(): boolean;
  /** The card stands at a place of the scroll again. */
  onRest(): void;
  /** Gets every change of the three numbers. */
  onProgress?: (progress: LayeredCardProgress) => void;
}

/** Where the card is and how it moves, see `createCardPlace`. */
export type CardPlace = ReturnType<typeof createCardPlace>;

/**
 * One number says where the card is: above 0 it is the scroll position, below 0 the card is moved down by that much. A finger, momentum
 * and springs all go on from that number, so speed is not lost between them.
 */
export function createCardPlace(parts: LayerParts, { isBack, onRest, onProgress }: CardPlaceOptions) {
  const { root, view, back, card, ring } = parts;
  /** Browsers without scroll timelines get the progress from here. */
  const isClock = !CSS.supports("animation-timeline: scroll()");
  const last: LayeredCardProgress = { progress: -1, pull: -1, reveal: -1 };
  let sizes: LayerSizes = { full: 1, away: 1 };
  /** Whether the layer is in front of the card. */
  let isFront = false;
  /** Whether the ring shows: for a pull, not for the swing of the spring. */
  let hasRing = root.hasAttribute("data-refreshing");
  /** The card is moved down by this much. */
  let offset = 0;
  let target = 0;

  /** Writes the numbers that changed. */
  const report = (): void => {
    const progress = clamp(view.scrollTop / sizes.full, 0, 1);
    const pull = isFront ? 0 : clamp(offset / ARMED, 0, 1);
    const reveal = isFront ? clamp(offset / sizes.away, 0, 1) : 0;
    const isSame = progress === last.progress && pull === last.pull && reveal === last.reveal;
    if (isSame) return;
    if (isClock && progress !== last.progress) {
      root.style.setProperty("--layered-card-progress", progress.toFixed(4));
    }
    if (pull !== last.pull) {
      if (!reducesMotion()) back.style.setProperty("--layered-card-pull", pull.toFixed(4));
      ring?.style.setProperty("--layered-card-pull", pull.toFixed(4));
    }
    if (reveal !== last.reveal) back.style.setProperty("--layered-card-reveal", reveal.toFixed(4));
    const isFull = progress === 1;
    if (isFull !== (last.progress === 1)) root.toggleAttribute("data-full", isFull);
    Object.assign(last, { progress, pull, reveal });
    onProgress?.({ progress, pull, reveal });
  };

  /** Puts the layer in front of the card, or behind it again. */
  const setFront = (isOn: boolean): void => {
    if (isOn === isFront) return;
    isFront = isOn;
    root.toggleAttribute("data-front", isOn);
  };

  /** How card and ring look at a place below 0. */
  const poseOf = (place: number) => {
    const styles = [[card, { transform: `translate3d(0, ${-place}px, 0)` }] as const];
    if (!ring) return styles;
    return [...styles, [ring, { opacity: hasRing ? clamp((-place - 14) / 24, 0, 1) : 0 }] as const];
  };

  /** Remembers how far down the card is, and tells it. */
  const moved = (place: number): void => {
    offset = Math.max(0, -place);
    report();
  };

  /** Moves the card only: keyframes, off the main thread. */
  const slide = springValue(0, { pose: poseOf, follow: moved });
  /** Crosses into the scroll position: drawn on every frame. */
  const glide = springValue(0, {
    draw(place) {
      if (place >= 0 && !isBack()) setFront(false);
      const top = Math.max(0, place);
      if (Math.abs(view.scrollTop - top) > 0.05) view.scrollTop = top;
      for (const [element, styles] of poseOf(Math.min(0, place))) Object.assign(element.style, styles);
      moved(place);
    },
  });
  let active: SpringValue = slide;

  /** Reads where the card is, also on its way. */
  const now = (): number => {
    if (active.isMoving) return active.get();
    return offset > 0 ? -offset : view.scrollTop;
  };

  /** Ends a motion: at a place of the scroll nothing of ours is left on the card. */
  const rest = (): void => {
    root.removeAttribute("data-moving");
    if (offset > 0) return;
    setFront(false);
    hasRing = false;
    // A transform at rest would keep `position: fixed` inside the card from working.
    card.style.transform = "";
    if (ring) ring.style.opacity = "";
    onRest();
  };

  return {
    now,
    rest,
    report,
    setFront,
    /** Tells whether the layer is in front of the card. */
    isFront: (): boolean => isFront,
    /** Tells whether a spring moves it. */
    isMoving: (): boolean => active.isMoving,
    /** Where the last spring goes to. */
    target: (): number => target,
    /** How far down the card is moved. */
    offset: (): number => offset,
    /** How far the card can go, as last measured. */
    sizes: (): LayerSizes => sizes,
    /** The share of the way to full, as last told. */
    progress: (): number => last.progress,

    /** Reads the sizes of the present layout. */
    measure(): void {
      sizes = parts.measure();
    },

    /** Allows the ring to show, or keeps it hidden. */
    showRing(isOn: boolean): void {
      hasRing = isOn;
    },

    /** Marks the card as moving: a finger, a wheel or a spring has it. */
    hold: (): void => root.setAttribute("data-moving", ""),

    /** Stops a spring where it is. */
    stop: (): void => active.stop(),

    /** Puts it to a place at once, also one of the scroll. */
    put(place: number): void {
      active = glide;
      glide.set(place);
    },

    /** Moves the card only and leaves the scroll alone: a write to it ends a scroll of iOS. */
    putCard(place: number): void {
      active = slide;
      slide.set(place);
    },

    /** Ends a flight when a finger or a wheel takes the scroll over. A flight of the card alone goes on. */
    yieldToScroll(): void {
      if (!active.isMoving || now() <= 0) return;
      active.stop();
      rest();
    },

    /** Lets a spring take it to a place, with the speed it has when none is given. */
    fly(to: number, velocity = active.velocity(), spring = to === 0 ? SOFT : FIRM): void {
      const place = now();
      active.stop();
      target = to;
      active = place <= 0 && to <= 0 ? slide : glide;
      root.setAttribute("data-moving", "");
      active.set(place);
      active.to(to, { velocity, ...spring, onRest: rest });
    },
  };
}
