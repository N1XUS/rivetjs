// `@rivetjs/cdk/list-motion/wrap`: things that stand side by side and wrap to the next line (tags, chips, swatches) move to their new places
// when one comes or goes. Rivet-authored. Spec: docs/design/specs/2026-12-24-list-motion-design.md.
//
// - One that goes shrinks where it is, and the others close up a moment later, one after the other. One that comes grows in its place.
// - To another line like a word in a text: out at one end, in at the other. Everything goes the way the text runs, nothing crosses.
// - One that leaves a list and comes into another in the same change flies from the one to the other.
import { reducesMotion } from "../gestures/utils.ts";
import { cardsOf, holdRoom, isWithin, moveAround, moveCard } from "./card.ts";
import { isAtRest, playerOf, stateAt, STILL, type Flight, type Point } from "./flight.ts";
import { atOnce, followersOf, isAlone, neighboursOf, type Followers, type Neighbour } from "./follow.ts";
import { boxOf, copyOf, layOver, type Leaving } from "./leaving.ts";
import {
  bandOf,
  calmer,
  dress,
  isAsked,
  isBrowser,
  isDropped,
  isThere,
  keyOf,
  listen,
  makeRoom,
  onNewWidth,
  measureIn,
  originOf,
  rectOf,
  rowsIn,
  stylist,
  touches,
  undoAll,
  windowHeight,
  windowScale,
  type RowsChange,
} from "./page.ts";

export type { RowsChange };

export interface WrapMotionOptions {
  /** What belongs to the list and stands around it (label, description): what is below the list in it follows its height. */
  readonly frame?: HTMLElement | null | undefined;
  readonly isDisabled?: boolean | undefined;
}

export interface WrapMotionController {
  /** Call it right before the items change, in the same task. It is cheap to call it once too often. */
  before(change: RowsChange): void;
  /** Everything is at its place, at once. */
  finish(): void;
  readonly isMoving: boolean;
  destroy(): void;
}

const PULL = 21;
const WRAP_PULL = 30;
const GOING_PULL = 45;
/** The gap a tag leaves is seen for a moment, then the others close up one after the other. */
const FIRST = 40;
const NEXT = 24;
const MOST = 5;
const GROWING = 60;
/** The size a tag has when nobody sees it. */
const SMALL = 0.72;

/** `at` counts from its place: right, down, and how pale it is. */
interface Item extends Flight, Leaving {
  key: string;
  x: number;
  y: number;
  /** It grows and shrinks while it fades. */
  isGrowing: boolean;
  isLeaving: boolean;
  box?: HTMLElement | undefined;
}

interface Snapshot {
  rows: HTMLElement;
  items: Item[];
  left: number;
  top: number;
  height: number;
  /** The boxes around the list whose edges may follow, the inner one first, and where they were. */
  frames: { card: HTMLElement; top: number; bottom: number }[];
  /** What stands around the card on the page. */
  neighbours: Neighbour[];
  /** What could be seen of the list, in the window. */
  band: { top: number; bottom: number };
  isAllowed: boolean;
  /** Pictures of what can be seen: a tag is emptied when it goes. */
  copies: Map<string, HTMLElement>;
}

/** Lists that change in this very moment: something may go from one to the other. */
const round = new Set<Snapshot>();
const isIn = (rows: HTMLElement, key: string): boolean => rowsIn(rows).some((element) => keyOf(element) === key);
let waiting = 0;

export function attachWrapMotion(options: WrapMotionOptions = {}): WrapMotionController {
  let run:
    | {
        items: Item[];
        edges: { card: HTMLElement; upper: Flight | undefined; lower: Flight | undefined }[];
        followers: Followers;
        clock: Animation | undefined;
        animations: readonly Animation[];
        undo: (() => void)[];
      }
    | undefined;
  let snapshot: Snapshot | undefined;
  let isGone = false;
  const isCalm = calmer();
  listen();

  const clear = (): void => {
    if (!run) return;
    for (const animation of run.animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    undoAll(run.undo);
    run = undefined;
  };
  const finish = (): void => {
    const items = run?.items ?? [];
    clear();
    for (const { box } of items) box?.remove();
  };

  const look = (rows: HTMLElement): Snapshot => {
    measureIn(rows);
    const { left, height } = rectOf(rows);
    const top = originOf(rows);
    const time = run?.clock?.currentTime;
    const ms = typeof time === "number" ? time : 0;
    const moving = new Map(run?.items.map((item) => [item.el, { ...item, ...stateAt(item, ms), delay: Math.max(0, item.delay - ms) }]));
    const items = rowsIn(rows).map((el): Item => {
      const known = moving.get(el);
      if (known) return known;
      const rect = rectOf(el);
      return {
        ...{ key: keyOf(el), el, x: rect.left - left, y: rect.top - top, w: rect.width, h: rect.height },
        within: el.parentElement === rows ? undefined : el.parentElement!,
        rim: { isFirst: !el.previousElementSibling, isLast: !el.nextElementSibling },
        ...{ at: STILL, speed: STILL, to: STILL, pull: PULL, delay: 0, isGrowing: false, isLeaving: false },
      };
    });
    const { frame } = options;
    const drawn = cardsOf(rows);
    /** How far an edge of a card still is from its place. */
    const lagOf = (card: HTMLElement | undefined, side: "upper" | "lower"): number => {
      const flight = run?.edges.find((edge) => edge.card === card)?.[side];
      return flight ? stateAt(flight, ms).at[0] - flight.to[0] : 0;
    };
    const { top: bandTop, bottom: bandBottom } = bandOf(rows);
    const frames = (frame?.contains(rows) && !drawn.includes(frame) ? [frame, ...drawn.filter((card) => card.contains(frame) || rows === card)] : drawn)
      .sort((a, b) => (a.contains(b) ? 1 : -1))
      .map((card) => ({ card, top: rectOf(card).top + lagOf(card, "upper"), bottom: rectOf(card).bottom + lagOf(card, "lower") }));
    return {
      rows,
      items: [...items, ...[...moving.values()].filter((item) => item.isLeaving)],
      left,
      top,
      height: height + lagOf(run?.edges[0]?.card, "lower"),
      band: { top: bandTop, bottom: bandBottom },
      frames,
      neighbours: reducesMotion() ? [] : neighboursOf(frames[0]?.card ?? rows, run?.followers, ms),
      isAllowed: true,
      copies: new Map(),
    };
  };

  const before = ({ rows, from, to, isQuick }: RowsChange): void => {
    if (snapshot) {
      if (isQuick || options.isDisabled || isDropped()) snapshot.isAllowed = false;
      return;
    }
    if (isGone || !isBrowser() || !rows.isConnected || typeof rows.animate !== "function") return;
    if (from && from === to) return finish();
    const isAllowed = isCalm(isAsked()) && !options.isDisabled && !isQuick && !isDropped() && !document.hidden;
    if (!isAllowed && !run) return;
    snapshot = look(rows);
    snapshot.isAllowed = isAllowed;
    if (isAllowed && !reducesMotion()) {
      const { items, copies, band, top } = snapshot;
      for (const { key, el, y, at, h } of items) {
        const copy = el.isConnected && rows.contains(el) && touches(band, top + y + at[1], h) ? copyOf(el) : null;
        if (copy) copies.set(key, copy);
      }
    }
    round.add(snapshot);
    waiting++;
    atOnce(rows, () => {
      try {
        play();
      } finally {
        if (!--waiting) round.clear();
      }
    });
  };

  const play = (): void => {
    const last = snapshot!;
    snapshot = undefined;
    const { rows } = last;
    clear();
    const drop = (): void => {
      for (const { box } of last.items) box?.remove();
    };
    if (isGone || !last.isAllowed || !rows.isConnected || !rows.getClientRects().length) return drop();
    measureIn(rows);
    const { left, height, width } = rectOf(rows);
    const top = originOf(rows);
    const { scroller, ...cut } = bandOf(rows);
    // A list that gets smaller still shows what it showed.
    const band = { top: Math.min(cut.top, last.band.top) - top, bottom: Math.max(cut.bottom, last.band.bottom) - top };
    // Old places as the eye saw them, also when the list itself has moved.
    const by = [last.left - left, last.top - top] as const;
    const old = new Map(last.items.map((item) => [item.key, item]));
    const elements = rowsIn(rows).filter((element) => element.getClientRects().length);
    const keys = new Set(elements.map(keyOf));

    /** Where a new one stood in another list a moment ago. */
    const originOfNew = (key: string): readonly [number, number] | undefined => {
      for (const other of round) {
        const item = other !== last && !isIn(other.rows, key) ? other.items.find((one) => one.key === key && !one.isLeaving) : undefined;
        if (item) return [other.left + item.x + item.at[0] - left, other.top + item.y + item.at[1] - top];
      }
      return undefined;
    };
    const arrivals = new Map(elements.filter((element) => !old.has(keyOf(element))).map((element) => [element, originOfNew(keyOf(element))]));
    const stayed = last.items.filter((item) => !item.isLeaving && keys.has(item.key)).length;
    const had = last.items.filter((item) => !item.isLeaving).length;
    // The first ones of all, or other ones altogether: that is another list. A single one has been added.
    if (!stayed && arrivals.size && (had || arrivals.size > 1) && ![...arrivals.values()].some(Boolean)) return drop();

    if (reducesMotion()) {
      drop();
      for (const element of arrivals.keys()) element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      return;
    }

    const forward = getComputedStyle(rows).direction === "rtl" ? -1 : 1;
    const isSeen = (y: number, h: number): boolean => touches(band, y, h);
    const items: Item[] = [];
    let turn = 0;
    const late = (first: number): number => first + Math.min(turn++, MOST) * NEXT;
    for (const el of elements) {
      const key = keyOf(el);
      const rect = rectOf(el);
      const [x, y, w, h] = [rect.left - left, rect.top - top, rect.width, rect.height];
      const item: Item = {
        ...{ key, el, x, y, w, h },
        within: el.parentElement === rows ? undefined : el.parentElement!,
        rim: { isFirst: !el.previousElementSibling, isLast: !el.nextElementSibling },
        ...{ at: STILL, speed: STILL, to: STILL, pull: PULL, delay: 0, isGrowing: false, isLeaving: false },
      };
      const was = old.get(key);
      if (!was) {
        if (!isSeen(y, h)) continue;
        const from = arrivals.get(el);
        if (from) item.at = [from[0] - x, from[1] - y, 0];
        else Object.assign(item, { at: [0, 0, 1], isGrowing: true, delay: GROWING });
        items.push(item);
        continue;
      }
      was.box?.remove();
      const isBusy = Math.hypot(was.speed[0], was.speed[1]) > 8;
      const eye = [was.x + was.at[0] + by[0] - x, was.y + was.at[1] + by[1] - y] as const;
      if (!isSeen(y, h) && !isSeen(y + eye[1], h)) continue;
      item.isGrowing = was.isGrowing;
      const isSameLine = Math.abs(was.y + was.at[1] - y) < h / 2;
      if (isSameLine || isBusy || was.isLeaving) {
        Object.assign(item, { at: [...eye, was.at[2]], speed: was.speed });
        if (!isBusy && Math.hypot(...eye) > 0.5) item.delay = Math.max(was.delay, late(FIRST));
      } else if (was.at[2] > 0.02) {
        // On its way in at the end of a line: it goes on doing that, in the new one.
        Object.assign(item, { at: was.at, speed: was.speed, delay: was.delay, pull: was.pull });
      } else {
        const way = (was.y > y ? -1 : 1) * forward * h * 0.8;
        const copy = copyOf(el);
        if (copy)
          items.push({
            ...was,
            el: copy,
            box: undefined,
            at: [by[0], by[1], 0],
            speed: STILL,
            to: [by[0] + way, by[1], 1],
            pull: GOING_PULL,
            delay: 0,
            isLeaving: true,
          });
        Object.assign(item, { at: [-way, 0, 1], pull: WRAP_PULL, delay: late(FIRST * 1.75), isGrowing: false });
      }
      if (!isAtRest(item)) items.push(item);
    }
    for (const item of last.items) {
      if (keys.has(item.key) && !(item.isLeaving && item.box?.isConnected)) continue;
      const [x, y] = [item.at[0] + by[0], item.at[1] + by[1]];
      const hasGone = [...round].some((other) => other !== last && !other.items.some((one) => one.key === item.key) && isIn(other.rows, item.key));
      const el = item.box ? item.el : isThere(item.el) ? copyOf(item.el) : (last.copies.get(item.key) ?? item.el);
      if (hasGone || !el || item.at[2] > 0.98 || !isSeen(item.y + y, item.h)) {
        item.box?.remove();
        continue;
      }
      items.push({
        ...item,
        el,
        at: [x, y, item.at[2]],
        to: item.isLeaving && !item.isGrowing ? [item.to[0], y, 1] : [x, y, 1],
        isGrowing: item.isLeaving ? item.isGrowing : true,
        pull: GOING_PULL,
        delay: 0,
        isLeaving: true,
      });
    }

    // What stands below the list follows its height.
    const undo: (() => void)[] = [];
    const style = stylist(undo);
    const player = playerOf();
    const view = { top: 0, bottom: windowHeight() };
    const edgeOf = (was: number, y: number): Flight | undefined =>
      Math.abs(y - was) > 0.5 && (touches(view, was, 1) || touches(view, y, 1))
        ? { at: [was - top, 0, 0], speed: STILL, to: [y - top, 0, 0], pull: PULL, delay: FIRST }
        : undefined;
    const edges = last.frames.flatMap((was) => {
      const { card } = was;
      const now = rectOf(card);
      const [upper, lower] = card.contains(rows) ? [edgeOf(was.top, now.top), edgeOf(was.bottom, now.bottom)] : [];
      return upper || lower ? [{ card, by: lower ? was.bottom - now.bottom : 0, upper, lower }] : [];
    });

    const around = followersOf(last.neighbours, rows);

    // The pictures of those that left.
    const boxes = items.filter((item) => item.isLeaving);
    const parent = rows.parentElement!;
    if (boxes.length) {
      makeRoom(parent, style);
      const added = document.createDocumentFragment();
      for (const item of boxes) {
        item.box ??= boxOf(item, rows, []);
        dress(item.box, { width: `${width}px`, zIndex: "0" });
        added.append(item.box);
      }
      parent.append(added);
      const now = rectOf(rows);
      if (Math.abs(now.top - top + rows.scrollTop) > 0.1 || Math.abs(now.height - height) > 0.1) {
        // Rules for neighbours (`:last-child`, space between) see them.
        for (const { box } of boxes) box!.remove();
      } else layOver(boxes.map((item) => ({ box: item.box!, row: item.el, left: left + item.x, top: top + item.y })));
    }

    const hold = Math.max(0, ...edges.map(({ by }) => by));
    const held =
      hold || edges.some(({ upper }) => upper && upper.at[0] < upper.to[0])
        ? holdRoom({ cards: edges.map(({ card }) => card), rows, scroller, hold, scrollerHeight: 0, isAlone: isAlone(), style })
        : undefined;

    const poses = items.map((item) => {
      const { opacity, transform } = getComputedStyle(item.box ?? item.el);
      const [light, rest] = [Number(opacity), transform === "none" ? "" : ` ${transform}`];
      const hasFade = item.at[2] > 0 || item.to[2] > 0;
      const isStill = !item.box && getComputedStyle(item.el).position === "static";
      return {
        isStill,
        pose: ([x, y, f]: Point): Keyframe => ({
          transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)${rest}${item.isGrowing ? ` scale(${(1 - (1 - SMALL) * f).toFixed(4)})` : ""}`,
          ...(hasFade && { opacity: light * Math.min(1, Math.max(0, 1 - f)) }),
        }),
      };
    });
    items.forEach((item, i) => {
      const { isStill, pose } = poses[i]!;
      if (!item.box) {
        if (isStill) style(item.el, "position", "relative");
        style(item.el, "z-index", arrivals.get(item.el) ? "3" : "1");
      }
      // It shrinks around its own middle, not that of the list it lies in.
      else if (item.isGrowing) dress(item.box, { transformOrigin: middleOf(item) });
      player.start([item.box ?? item.el], item, pose);
    });
    // The card is as high as it was: what stands in it below the list still follows it.
    const [first] = last.frames;
    if (
      first &&
      first.card !== rows &&
      first.card.contains(rows) &&
      !isWithin(scroller, first.card) &&
      Math.abs(last.top + last.height - top - height) > 0.5 &&
      !edges.some((edge) => edge.card === first.card && edge.lower)
    ) {
      const lower: Flight = { at: [last.top + last.height - top, 0, 0], speed: STILL, to: [height, 0, 0], pull: PULL, delay: FIRST };
      moveAround({ card: first.card, inner: rows, origin: top, upper: undefined, lower, floor: Infinity, held: undefined, player });
    }
    edges.forEach(({ card, upper, lower }, i) =>
      moveCard({ card, inner: i ? undefined : rows, rows, origin: top, upper, lower, floor: Infinity, held, player, style, undo }),
    );
    const followers = around.start(player, { pull: PULL, delay: FIRST });
    if (!player.longest) return undoAll(undo);
    run = { items, edges, followers, clock: player.clock, animations: player.animations, undo };
    player.longest.onfinish = finish;
    undo.push(onNewWidth(finish));
  };

  return {
    before,
    finish,
    get isMoving() {
      return run !== undefined;
    },
    destroy() {
      isGone = true;
      finish();
    },
  };
}

function middleOf({ box, el }: Item): string {
  const outer = rectOf(box!);
  const inner = rectOf(el);
  return `${inner.left + inner.width / 2 - outer.left}px ${inner.top + inner.height / 2 - outer.top}px`;
}
