// What stands next to the list on its page, up to the page itself: when the list gets shorter or longer, that goes to its new place on the
// curve of the rows. Nothing here knows how the page is laid out: places before and after are measured, and what has not moved (another
// column, something fixed) has nowhere to go. Things that do not touch before and after do not touch on the way, they all share one curve.
import { batch } from "@rivetjs/reactivity";
import { isAtRest, stateAt, STILL, type Flight, type Player } from "./flight.ts";
import { rectOf, touches, windowHeight } from "./page.ts";

export interface Neighbour {
  el: HTMLElement;
  /** Where the eye saw it, from the top of the window. */
  top: number;
  /** Per second. */
  speed: number;
}

/** What went along with a change: whose edge has reached where is asked at the next one. */
export type Followers = Map<HTMLElement, Flight>;

/** Lists that change in this very moment, of all controllers. */
const round = new Set<HTMLElement>();
let waiting = 0;

/** `play` runs when everything has changed. */
export function atOnce(rows: HTMLElement, play: () => void): void {
  round.add(rows);
  waiting++;
  queueMicrotask(() => {
    try {
      // The first mouse click of a page keeps its changes for the next task. A batch lets them go first, also an empty one.
      batch(() => {});
      play();
    } finally {
      if (!--waiting) round.clear();
    }
  });
}

/** The only list that changes: the room it had can be kept for a while. With more of them the page is what it will be, at once. */
export const isAlone = (): boolean => round.size < 2;

/** So many in a row that nobody sees: the rest of the page is further away. */
const FAR = 8;
/** More elements are not looked through for a fixed one. */
const MANY = 2000;

const OURS = "[data-list-leaving], [data-list-ground], script, style, link, template";

/** Something in it hangs on the window: that would hang on `el` as soon as `el` has a transform. */
function holdsFixed(el: HTMLElement): boolean {
  const all = el.getElementsByTagName("*") as HTMLCollectionOf<HTMLElement>;
  if (all.length > MANY) return false;
  for (const one of all) if (one.offsetParent === null && one.getClientRects?.().length && getComputedStyle(one).position === "fixed") return true;
  return false;
}

/** The neighbours of `base`, the outer box of the list, and those of every box around it. */
export function neighboursOf(base: HTMLElement, last: Followers | undefined, ms: number): Neighbour[] {
  const found: Neighbour[] = [];
  const view = windowHeight();
  /** Whether it is anywhere near the window. */
  const add = (el: Element): boolean => {
    if (!(el instanceof HTMLElement) || el.matches(OURS)) return true;
    const { top, height } = rectOf(el);
    if (!height) {
      // A box of its own it is not, but what is in it may be.
      if (el.firstElementChild && getComputedStyle(el).display === "contents") for (const child of el.children) add(child);
      return true;
    }
    if (!touches({ top: -view / 2, bottom: view * 1.5 }, top, height)) return false;
    if (getComputedStyle(el).position === "fixed") return true;
    if (holdsFixed(el)) for (const child of el.children) add(child);
    else {
      const flight = last?.get(el);
      found.push({ el, top, speed: flight ? stateAt(flight, ms).speed[0] : 0 });
    }
    return true;
  };
  for (let box = base; box !== document.body && box.parentElement; box = box.parentElement) {
    // Out of the flow: nothing outside knows how high it is.
    if (/absolute|fixed/.test(getComputedStyle(box).position)) break;
    for (const next of ["previousElementSibling", "nextElementSibling"] as const) {
      let far = 0;
      for (let el = box[next]; el && far < FAR; el = el[next]) far = add(el) ? 0 : far + 1;
    }
  }
  return found;
}

/** Its own transform moves already, for whoever it was that asked for it. */
const isTaken = (el: HTMLElement, mine: WeakSet<Animation>): boolean =>
  el.getAnimations().some((one) => !mine.has(one) && one.effect instanceof KeyframeEffect && one.effect.getKeyframes().some((frame) => "transform" in frame));

/** Animations that only push something along: more than one of them may be on an element, for two lists. */
const pushes = new WeakSet<Animation>();

export interface Edge {
  /** The lower edge of the card. */
  flight: Flight;
  /** It does not go below that. */
  floor: number;
}

/**
 * To be called when the page has changed and before anything of this module has touched it; `start` when the card keeps the room it had.
 * `edge` is given when the card waits for its rows: what stands below it waits as well.
 */
export function followersOf(
  neighbours: readonly Neighbour[],
  rows: HTMLElement,
): { start(player: Player, how: Pick<Flight, "pull" | "delay">, edge?: Edge): Followers } {
  const others = [...round].filter((other) => other !== rows);
  const view = { top: 0, bottom: windowHeight() };
  const moved = neighbours
    // A list that changes as well sees to its own neighbours.
    .filter(({ el }) => el.isConnected && !others.some((other) => el.contains(other)))
    .map((one) => ({ ...one, rest: rectOf(one.el).top, height: rectOf(one.el).height }))
    .filter(({ top, rest, height }) => height && (touches(view, top, height) || touches(view, rest, height)));
  return {
    start(player, how, edge) {
      const followers: Followers = new Map();
      const { bottom } = rectOf(rows);
      const places = moved.map(({ el }) => rectOf(el).top);
      moved.forEach(({ el, top, speed, rest }, i) => {
        const way = top - rest;
        /** The room the card keeps has pushed it down. */
        const push = places[i]! - rest;
        const flight: Flight = { ...how, at: [way, 0, 0], speed: [speed, 0, 0], to: STILL };
        if ((isAtRest(flight) && Math.abs(push) < 0.1) || isTaken(el, pushes)) return;
        const { transform } = getComputedStyle(el);
        const own = transform === "none" ? "" : ` ${transform}`;
        const isShared = el.getAnimations().some((one) => pushes.has(one));
        const y = (value: number): Keyframe => ({ transform: `translateY(${(value - push).toFixed(2)}px)${isShared ? "" : own}` });
        const count = player.animations.length;
        const all = edge && Math.min(edge.floor, edge.flight.at[0]) - Math.min(edge.floor, edge.flight.to[0]);
        if (edge && all && way / all > 0 && way / all <= 1.01 && rest > bottom - push - 0.5) {
          const end = Math.min(edge.floor, edge.flight.to[0]);
          player.start([el], edge.flight, ([at]) => y(((Math.min(edge.floor, at) - end) * way) / all));
        } else player.start([el], flight, ([at]) => y(at));
        followers.set(el, flight);
        for (const animation of player.animations.slice(count)) {
          pushes.add(animation);
          if (isShared) (animation.effect as KeyframeEffect).composite = "add";
        }
      });
      return followers;
    },
  };
}
