// A panel is its button, opened. It starts at the edge of the button, as wide as the button, and runs out to its size; closing is the way
// back. One number, 0 to 1, drives the cut, the travel and the light of the panel, its shadow and everything that travels with it, so all
// of it turns round together, from the place and with the speed it has.
//
// - The layout is final from the start: the panel stands where the positioning put it, and is cut to the part that is seen (`frames.ts`).
// - transform and opacity only, played by the browser. At rest there are no styles, no layers and no animation frames.
// - The button is never touched: it stays in sight, the panel comes and goes in front of it.
// - A closed panel keeps the last moment of its way until it is taken away, and everything is released with it: one thing less for an
//   instant would be seen as a flick.
// - Which side it comes from is read from the places of panel and anchor, so a flipped panel comes from the side it is on.
import { clamp, directionOf, reducesMotion } from "../gestures/utils.ts";
import { springValue } from "../gestures/spring.ts";
import { copyInto, framesOf, frontOf, type Cut, type Styled } from "./frames.ts";
import { borrowStyles, inStyles, isDrawn, paced, px, put, ramp, scaleOf, shadowOf } from "./layers.ts";
import type { Box, PanelMotionController, PanelSource } from "./types.ts";

/** Open looks finished after 200 ms, closed after 130. */
const OPENING = paced(25);
const CLOSING = paced(36);
/** Longer than two frames between the start of an opening and its first picture: the page was busy, the way starts again. */
const LATE = 34;
/** A panel never starts narrower than this. */
const NARROWEST = 40;
/** How much of its height is there at the start: about one line. */
const LINE = [24, 36] as const;
/** A panel beside a row: this share of its width is still cut off at the start. */
const BESIDE = 0.55;
/** Reduced motion, or nothing left to go back into. */
const FADE = 100;
/** A part comes along only when it is this close, sideways: a long way across the page is too much motion. */
const CLOSE_BY = 60;

interface Way extends Cut {
  /** How far the closed panel is moved towards its anchor. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** The words sit at the moving start edge. */
  words: number;
  /** What all of it was measured from. */
  from: string;
}

/** What is moved together with its words, and how it looks at rest. */
interface Part {
  element: HTMLElement;
  opacity: number;
  transform: string;
}

interface Shared {
  big: HTMLElement;
  copy: HTMLElement;
  /** From the big one, as it lies in the panel, to the small one. */
  x: number;
  y: number;
  scale: number;
}

/** Another panel that lies on this one and goes with it. */
export interface Follower {
  panel: HTMLElement;
  /** The panel below begins to close: this one is where it should be, at once. */
  settle(): void;
  /** The panel below is opened again although it was closing. */
  onReturn(): void;
}

export interface PanelHandle {
  /** Everything at its place, at once. */
  finish(): void;
  readonly followers: Set<Follower>;
}

const handles = new WeakMap<HTMLElement, PanelHandle>();
/** The motion of a panel, for what is laid into it. */
export const handleOf = (panel: HTMLElement): PanelHandle | undefined => handles.get(panel);

/** Which part of a panel of this size is seen when it is closed. */
export function closedCut(panel: Box, anchor: Box, side: string | null): Cut & { x: number; y: number } {
  const isBeside = side === "left" || side === "right";
  const line = Math.min(panel.height, clamp(anchor.height, ...LINE));
  const least = isBeside ? line : Math.min(panel.width, NARROWEST);
  /** Both ends of a side that runs along the anchor. */
  const ends = (from: number, size: number, at: number, length: number, keep: number): [number, number] => {
    const first = clamp(at - from, 0, size - keep);
    const second = clamp(from + size - at - length, 0, size - keep);
    // A point has no width: what is seen lies around it.
    const over = Math.max(0, first + second - (size - keep));
    const share = Math.min(first, over / 2);
    const rest = Math.min(second, over - share);
    return [first - Math.min(first, over - rest), second - rest];
  };
  if (isBeside) {
    const [top, bottom] = ends(panel.top, panel.height, anchor.top, anchor.height, least);
    const far = panel.width * BESIDE;
    return side === "right" ? { top, bottom, left: 0, right: far, x: -10, y: 0 } : { top, bottom, left: far, right: 0, x: 10, y: 0 };
  }
  const [left, right] = ends(panel.left, panel.width, anchor.left, anchor.width, least);
  const most = panel.height - line;
  // A panel without enough room lies over its anchor (`shouldPush`): it runs out of the edge of the anchor both ways.
  if (side === "top") {
    const gap = anchor.top - panel.top - panel.height;
    const over = clamp(-gap, 0, most);
    return { left, right, top: most - over, bottom: over, x: 0, y: over ? 0 : clamp(gap, 0, 16) + 2 };
  }
  const gap = panel.top - anchor.top - anchor.height;
  const over = side === "bottom" ? clamp(-gap, 0, most) : 0;
  return { left, right, top: over, bottom: most - over, x: 0, y: side === "bottom" && !over ? -clamp(gap, 0, 16) - 2 : 0 };
}

const isElement = (node: Element): node is HTMLElement => "style" in node;

/** The parts of a panel that hold its words, without the ones that travel on their own. */
export function wordsOf(box: Element, apart: readonly Element[]): HTMLElement[] {
  return [...box.children].flatMap((child) => {
    if (!isElement(child) || apart.includes(child)) return [];
    if (apart.some((part) => child.contains(part)) || getComputedStyle(child).display === "contents") return wordsOf(child, apart);
    // Not the buttons for screen readers, and not what has no height.
    return child.offsetHeight && (child.offsetWidth > 1 || child.offsetHeight > 1) ? [child] : [];
  });
}

/** Whether something between the panel and a part cuts what leaves it. */
function isCutOff(part: Element, panel: Element): boolean {
  for (let box: Element | null = part.parentElement; box; box = box.parentElement) {
    if (getComputedStyle(box).overflow !== "visible") return true;
    if (box === panel) return false;
  }
  return true;
}

type Curve = (at: number) => number;
interface Light {
  panel: Curve;
  words: Curve;
}

/** How much is seen on the way. The words of an opening panel wait until there is room for them, those of a closing one go first. */
const SEEN: Record<0 | 1, Light> = {
  1: { panel: (at) => ramp(at, 0, 0.23), words: (at) => ramp(at, 0.37, 0.37) },
  0: { panel: (at) => ramp(at, 0, 0.37), words: (at) => ramp(at, 0.6, 0.37) },
};

/** `curve` from `at` on, stretched so that it begins with what is seen: nothing jumps when a panel turns round. */
const joined = (curve: Curve, at: number, seen: number, to: 0 | 1): Curve => {
  const here = curve(at);
  if (to) return here < 1 ? (k) => seen + (1 - seen) * ramp(curve(k), here, 1 - here) : (k) => seen + (1 - seen) * ramp(k, at, 1 - at);
  return here > 0 ? (k) => Math.min(1, (seen * curve(k)) / here) : (k) => seen * ramp(k, 0, at);
};

const isOnScreen = (box: Box): boolean => box.left <= innerWidth && box.top <= innerHeight && box.left + box.width >= 0 && box.top + box.height >= 0;

export function attachPanelMotion(panel: HTMLElement, source: PanelSource): PanelMotionController {
  const frames = framesOf(panel, source.isNew?.());
  /** Styles of the panel and what is in it, given back when nothing moves any more. */
  const own = borrowStyles();
  const followers = new Set<Follower>();
  let state: "closed" | "opening" | "open" | "closing" = "closed";
  let way: Way | undefined;
  let words: Part[] = [];
  /** Of the panel at rest. */
  let lit = 1;
  let shared: Shared[] = [];
  let shadow: HTMLElement | undefined;
  /** What lies outside of the panel's opening: copies of the arrow and of the parts that travel. */
  let front: HTMLElement | undefined;
  let fades: Animation[] = [];
  let light = SEEN[1];
  let running: Promise<void> = Promise.resolve();
  /** The end of the present way. */
  let rest = (): void => {};
  /** Tells who waits for the opening that it is over. */
  let arrive = (): void => {};
  /** When an opening began that nobody has seen yet, else 0. */
  let unseen = 0;

  const value = springValue(0, {
    precision: 0.005,
    pose: (at) => {
      if (!way) return [];
      const { x, y, top, right, bottom, left, width, height, words: start } = way;
      const q = 1 - clamp(at, 0, 1);
      const seen = light.panel(at);
      const read = light.words(at);
      const cut = { top: top * q, right: right * q, bottom: bottom * q, left: left * q };
      const styles: Styled[] = frames.pose(cut, x * q, y * q);
      styles[styles.length - 1]![1].opacity = seen * lit;
      if (shadow) {
        const wide = (1 - ((left + right) * q) / width).toFixed(4);
        const high = (1 - ((top + bottom) * q) / height).toFixed(4);
        styles.push([
          shadow,
          { transform: `translate(${px((x + left) * q)}, ${px((y + top) * q)}) scale(${wide}, ${high})`, opacity: seen * ramp(at, 0.23, 0.77) },
        ]);
      }
      if (front) styles.push([front, { transform: `translate(${px(x * q)}, ${px(y * q)})`, opacity: seen }]);
      for (const { element, opacity, transform } of words)
        styles.push([element, { transform: `translateX(${px(start * q)})${transform}`, opacity: read * opacity }]);
      for (const { copy, x: dx, y: dy, scale } of shared) {
        styles.push([copy, { transform: `translate(${px((dx - x) * q)}, ${px((dy - y) * q)}) scale(${(1 + (scale - 1) * q).toFixed(4)})` }]);
      }
      const shift = words.length ? start : 0;
      for (const { panel: other } of followers) {
        const parts = framesOf(other).pose(cut, x * q, y * q);
        Object.assign(parts[parts.length - 1]![1], { transform: `translate(${px((x + shift) * q)}, ${px(y * q)})`, opacity: seen * (words.length ? read : 1) });
        styles.push(...parts);
      }
      return styles;
    },
  });

  /** Nothing is left of the way. */
  const clear = (): void => {
    own.giveBack();
    frames.off();
    for (const { panel: other } of followers) framesOf(other).off();
    shadow?.remove();
    front?.remove();
    shadow = front = way = undefined;
    words = [];
    shared = [];
  };

  /** Finds the way between panel and anchor. The panel may be on it already; `isNew`: something has another place or size now. */
  const measure = (anchor: Box | null = source.anchor(), isNew = !way): boolean => {
    if (!anchor || !panel.isConnected || !isOnScreen(anchor)) return false;
    const isFirst = !way;
    if (isFirst) lit = panel.style.opacity ? 1 : Number(getComputedStyle(panel).opacity) || 1;
    own.take(panel, ["transform", "opacity", "pointer-events"]);
    // Where it lies, not where it is on its way.
    frames.off();
    panel.style.transform = "none";
    const lie = frames.lie();
    const scale = scaleOf(panel);
    const seen = inStyles(panel.getBoundingClientRect(), scale);
    const { width, height } = lie;
    if (!width || !height) return false;
    const cut = closedCut({ left: seen.left, top: seen.top, width, height }, inStyles(anchor, scale), source.placement());
    const { borderRadius: radius } = getComputedStyle(panel);
    way = { ...cut, width, height, words: directionOf(panel) === 1 ? cut.left : -cut.right, from: basis(anchor) };
    shadow ??= shadowOf(panel, frames.outer);
    put(shadow, lie);
    if (isNew) {
      front?.remove();
      front = undefined;
      const tip = source.arrow?.() as HTMLElement | null | undefined;
      const pairs = findPairs();
      if (tip || pairs.length) front = frontOf(panel, frames.outer);
      if (tip) {
        copyInto(front!, tip);
        own.take(tip, ["opacity"]);
        tip.style.opacity = "0";
      }
      shared = pairs.map(([small, big]) => share(small, big, seen, scale));
      const isNarrow = width - cut.left - cut.right < width * 0.8;
      if (isFirst && isNarrow) {
        words = wordsOf(panel, [...shared.map(({ big }) => big), ...(tip ? [tip] : [])]).map((element): Part => {
          own.take(element, ["transform", "opacity"]);
          const { opacity, transform } = getComputedStyle(element);
          return { element, opacity: Number(opacity), transform: transform === "none" ? "" : ` ${transform}` };
        });
      }
    }
    if (front) put(front, lie);
    // Its boxes let presses through, or they would cover the button; the panel itself does not.
    panel.style.pointerEvents = "auto";
    frames.place(lie, cut, radius);
    for (const { panel: other } of followers) framesOf(other).place(lie, cut, radius);
    return true;
  };
  const basis = (anchor: Box): string => {
    const { left, top, right, bottom, maxHeight } = panel.style;
    const { offsetWidth, offsetHeight } = panel;
    const numbers = [anchor.left, anchor.top, anchor.width, anchor.height, offsetWidth, offsetHeight].map(Math.round);
    return [...numbers, left, top, right, bottom, maxHeight, source.placement()].join();
  };

  /** Parts of the anchor and of the panel that are the same thing. */
  const findPairs = (): [HTMLElement, HTMLElement][] => {
    const trigger = source.trigger();
    if (!trigger) return [];
    const parts = [...trigger.querySelectorAll<HTMLElement>("[data-shared]")];
    return [...panel.querySelectorAll<HTMLElement>("[data-shared]")].flatMap((big): [HTMLElement, HTMLElement][] => {
      const small = parts.find((part) => part.dataset.shared === big.dataset.shared);
      if (!small || isCutOff(big, panel)) return [];
      const [from, to] = [small.getBoundingClientRect(), big.getBoundingClientRect()];
      const isNear = Math.abs(from.left + from.width / 2 - to.left - to.width / 2) <= CLOSE_BY;
      return from.width && to.width && isNear ? [[small, big]] : [];
    });
  };
  const share = (small: HTMLElement, big: HTMLElement, seen: Box, scale: number): Shared => {
    const [from, to] = [small, big].map((part) => inStyles(part.getBoundingClientRect(), scale)) as [Box, Box];
    const copy = copyInto(front!, big, panel);
    Object.assign(copy.style, { position: "absolute", margin: "0", transformOrigin: "0 0", maxWidth: "none", boxSizing: "border-box" });
    put(copy, { left: to.left - seen.left - panel.clientLeft, top: to.top - seen.top - panel.clientTop, width: to.width, height: to.height });
    own.take(big, ["opacity"]);
    big.style.opacity = "0";
    return { big, copy, x: from.left - to.left, y: from.top - to.top, scale: from.width / to.width };
  };

  /** Without a way: less motion was asked for, or there is nothing to go back into. */
  const fade = (to: 0 | 1, isFirst: boolean): void => {
    const parts = [panel, ...[shadow, front].filter((layer) => layer !== undefined), ...[...followers].map(({ panel: other }) => other)];
    const seen = parts.map((part) => (isFirst ? 0 : Number(getComputedStyle(part).opacity)));
    for (const animation of fades) animation.cancel();
    if (to) clear();
    for (const part of parts) own.take(part, ["opacity"]);
    const mine = (fades = parts.map((part, i) => {
      part.style.opacity = String(to);
      return part.animate([{ opacity: seen[i]! }, { opacity: to }], { duration: FADE });
    }));
    mine[0]!.onfinish = () => {
      if (mine !== fades) return;
      fades = [];
      value.set(to);
      rest();
    };
  };

  const run = (to: 0 | 1, velocity: number): void => value.to(to, { velocity, ...(to ? OPENING : CLOSING), onRest: () => rest() });

  /** Back to the start: the time that has gone was not seen. */
  const restart = (): void => {
    value.set(0);
    unseen = performance.now();
    run(1, 0);
  };
  /** Focus that calls up a keyboard, or a slow page, may hold the first picture back for as long as half of the way. */
  const watchStart = (): void => {
    unseen = performance.now();
    requestAnimationFrame(() => {
      if (unseen && state === "opening" && way && !fades.length && performance.now() - unseen > LATE) restart();
      unseen = 0;
    });
  };

  const go = (to: 0 | 1): Promise<void> => {
    const isFirst = state === "closed" && to === 1;
    const velocity = value.velocity();
    value.stop();
    const at = value.get();
    arrive();
    state = to ? "opening" : "closing";
    panel.inert = !to;
    for (const follower of [...followers]) {
      if (to) follower.onReturn();
      else follower.settle();
    }
    return new Promise((resolve) => {
      arrive = to ? resolve : () => {};
      rest = () => {
        state = to ? "open" : "closed";
        if (to) clear();
        resolve();
      };
      if (!isDrawn(panel)) {
        value.set(to);
        return rest();
      }
      if (fades.length || reducesMotion()) return fade(to, isFirst);
      const before = { panel: light.panel(at), words: light.words(at) };
      const isTurned = way !== undefined && at > 0 && at < 1;
      if (!measure()) return fade(to, isFirst);
      const next = SEEN[to];
      light = isTurned ? { panel: joined(next.panel, at, before.panel, to), words: joined(next.words, at, before.words, to) } : next;
      run(to, velocity);
      if (isFirst) watchStart();
      else unseen = 0;
    });
  };

  const finish = (): void => {
    if (state !== "opening") return;
    for (const animation of fades.splice(0)) animation.cancel();
    value.set(1);
    rest();
  };
  handles.set(panel, { finish, followers });

  return {
    open() {
      if (state === "open") return Promise.resolve();
      if (state === "closing" || state === "closed") running = go(1);
      return running;
    },
    close() {
      // It was simply there: drawn by the server, or without an entrance. The way back starts from the open panel.
      if (state === "closed") value.set(1);
      if (state !== "closing") running = go(0);
      return running;
    },
    update() {
      if (!way || fades.length || (state !== "opening" && state !== "closing")) return;
      const anchor = source.anchor();
      if (!anchor || way.from === basis(anchor)) return;
      const velocity = value.velocity();
      value.stop();
      measure(anchor, true);
      if (unseen) restart();
      else run(state === "opening" ? 1 : 0, velocity);
    },
    destroy() {
      value.stop();
      for (const animation of fades.splice(0)) animation.cancel();
      clear();
      frames.remove();
      arrive();
      handles.delete(panel);
    },
  };
}
