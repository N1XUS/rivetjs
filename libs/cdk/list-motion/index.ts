// `@rivetjs/cdk/list-motion`: rows that move to their new places when a list changes: a sort, a row that unfolds, rows that are deleted or
// come back. Rivet-authored. Spec: docs/design/specs/2026-12-24-list-motion-design.md.
//
// - Whoever renders the rows says so just before it changes them (`before`). The old places are read then, the new ones in the same task
//   after the change, and the browser plays the way between: transform and opacity, no script per frame, nothing at rest.
//   Never clip-path: Safari draws that in the page's own thread, and everything else in the same animation with it.
// - A row owns a place, and a place opens or closes. All places of a change follow one curve in closed form (`flight.ts`), so rows that
//   touch at the start touch on the whole way, also when the next change comes half way.
// - Only rows that are seen before or after take part: inside every box that cuts them and inside the window. For the others nothing is
//   read, written or animated. They stand in as "right after (before) the last one that is seen".
// - The list belongs to whoever renders it: nothing is put into it. A row that left is shown in a box of its own (`leaving.ts`).
import { reducesMotion } from "../gestures/utils.ts";
import { cardsOf, holdRoom, isWithin, moveAround, moveCard } from "./card.ts";
import { isAtRest, playerOf, stateAt, STILL, type Flight, type Point, type State } from "./flight.ts";
import { atOnce, followersOf, isAlone, neighboursOf, type Followers, type Neighbour } from "./follow.ts";
import { boxOf, columnsOf, copyOf, layOver, type Rim } from "./leaving.ts";
import {
  bandOf,
  calmer,
  groundOf,
  insetOf,
  isAsked,
  isBrowser,
  isDropped,
  isLoose,
  isOpaque,
  isThere,
  isTyping,
  keyOf,
  listen,
  dress,
  makeRoom,
  onNewWidth,
  onOtherSide,
  measureIn,
  originOf,
  rectOf,
  rowsIn,
  stylist,
  touches,
  undoAll,
  windowHeight,
  windowScale,
  type Band,
  type RowOrder,
  type RowsChange,
  type SetStyle,
} from "./page.ts";

export type { RowOrder, RowsChange };

export interface ListMotionOptions {
  /**
   * The card around the list, whose edges follow the rows, with everything between the list and them. Left out: the next box around the rows
   * that has a colour, a border or a shadow. `null`: none.
   */
  readonly frame?: HTMLElement | null | undefined;
  readonly isDisabled?: boolean | undefined;
}

export interface ListMotionController {
  /** Call it right before the rows change, in the same task. It is cheap to call it once too often. */
  before(change: RowsChange): void;
  /** Everything is at its place, at once. */
  finish(): void;
  readonly isMoving: boolean;
  destroy(): void;
}

/** Looks finished after 280 ms. */
const PULL = 21;
const SORT_PULL = 24;
/** While somebody types: 200 ms, the next letter comes soon. */
const TYPING_PULL = 30;
const PALE_PULL = 45;
/** From one rising row to the next, and the longest anybody waits. */
const STEP = 34;
const LATEST = 150;
/** Rows a row may travel in a sort: from further away it starts at that distance. */
const REACH = 8;
/** How long a row that came by itself says so (`data-list-new`, for a tint). */
const NEW = 1500;
/** Above this many rows the first one in view is searched for instead of measuring all of them. */
const FEW = 64;
/**
 * The words of a closing row are gone before those of its neighbours reach them: that is when as much of it is closed as there is empty
 * room above and below the words of both. At the latest and at the soonest after these parts of its height.
 */
const GONE_LAST = 1 / 1.7;
const GONE_FIRST = 0.3;
/** A row that has fallen far comes in from this part of its height above. */
const RISE = 0.2;

/** How far the rows go. The mark under the pointer (`../row-mark`) may still be where a row was, below all that are left. */
function scrollHeightOf(scroller: HTMLElement, { style, dataset }: HTMLElement): number {
  if (dataset.rowMark === undefined) return scroller.scrollHeight;
  const names = ["--rv-row-mark-top", "--rv-row-mark-height"];
  const values = names.map((name) => style.getPropertyValue(name));
  for (const name of names) style.setProperty(name, "0px");
  const height = scroller.scrollHeight;
  names.forEach((name, i) => (values[i] ? style.setProperty(name, values[i]) : style.removeProperty(name)));
  return height;
}

function isSingle(order: RowOrder): boolean {
  let count = 0;
  for (const _ of order) if (++count > 1) return false;
  return count === 1;
}

/** A row that is measured: `y` from the top of the rows' element. */
interface Seen {
  key: string;
  el: HTMLElement;
  /** From the left edge of the list. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Its place: up to the next row, with the space between the two. */
  room: number;
  /** The section it stands in. */
  within: HTMLElement | undefined;
}

/** A row that takes part, in the order of the list. */
interface Slot extends Seen, Flight {
  /** The box a row without a place in the page is shown in. */
  box?: HTMLElement | undefined;
  isLeaving: boolean;
  rim: Rim;
  /** How much of the closed part goes at the top: half, or nothing for a row that has grown. */
  cut: number;
  isOnTop?: boolean;
}

interface Run {
  slots: Slot[];
  /** Pictures that only fade. */
  pale: Slot[];
  /** The cards whose edges follow, and where they and the rows were then. */
  edges: { card: HTMLElement; upper: Flight | undefined; lower: Flight | undefined; top: number }[];
  followers: Followers;
  origin: number;
  /** Rows that were not in the list before, and are still opening. */
  isNew: (key: string) => boolean;
  isSort: boolean;
  band: Band;
  /** All flights of a change share the time of its first animation. */
  clock: Animation | undefined;
  animations: Animation[];
  undo: (() => void)[];
}

interface Snapshot {
  change: RowsChange;
  from: RowOrder;
  top: number;
  band: Band;
  slots: Slot[];
  pale: Slot[];
  /** Rows without a key (an empty state, a sentinel) that were there. */
  loose: Set<string>;
  /** The cards around the rows, the inner one first. */
  cards: { card: HTMLElement; upper: State; lower: State }[];
  /** What stands around the card on the page. */
  neighbours: Neighbour[];
  /** The widths of the columns of a table. */
  columns: readonly number[];
  holderHeight: number;
  /** Where the first row belongs when nothing moves. */
  first: { el: HTMLElement; y: number } | undefined;
  isAllowed: boolean;
  isAsked: boolean;
  /** Copies of the rows that will not be there any more: whoever renders the list may empty them on the way out. */
  copies: Map<string, HTMLElement>;
}

const still = (y: number): State => ({ at: [y, 0, 0], speed: STILL });

/** The rows inside `band`, by their places. */
function seenIn(rows: HTMLElement, band: Band, all = rowsIn(rows)): Seen[] {
  const top = originOf(rows);
  const { left } = rectOf(rows);
  const measure = (el: HTMLElement): Seen => {
    const rect = rectOf(el);
    return {
      key: keyOf(el),
      el,
      x: rect.left - left,
      y: rect.top - top,
      w: rect.width,
      h: rect.height,
      room: rect.height,
      within: el.parentElement === rows ? undefined : el.parentElement!,
    };
  };
  if (band.bottom <= band.top) return [];
  let seen: Seen[] = [];
  if (all.length <= FEW)
    seen = all
      .map(measure)
      .filter((row) => row.h > 0 && touches(band, row.y, row.h))
      .sort((a, b) => a.y - b.y);
  else {
    let low = 0;
    let high = all.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (rectOf(all[middle]!).bottom - top <= band.top + 0.5) low = middle + 1;
      else high = middle;
    }
    for (; low < all.length; low++) {
      const row = measure(all[low]!);
      if (row.h > 0 && row.y >= band.bottom - 0.5) break;
      if (row.h > 0) seen.push(row);
    }
  }
  let space = 0;
  seen.forEach((row, i) => {
    const next = seen[i + 1];
    if (next) space = Math.max(-row.h / 2, next.y - row.y - row.h);
    row.room = row.h + space;
  });
  return seen;
}

/** The places of a few rows in a long list, in one walk. */
function placesOf(order: RowOrder, wanted: ReadonlySet<string>): Map<string, number> {
  const places = new Map<string, number>();
  let i = 0;
  for (const { key } of order) {
    const name = String(key);
    if (wanted.has(name)) {
      places.set(name, i);
      if (places.size === wanted.size) break;
    }
    i++;
  }
  return places;
}

/**
 * A coloured box whose lower edge can move without being drawn again: the outer part stands still and cuts, the inner one slides up and
 * down in it. The upper corners belong to the outer, the lower ones to the inner part, which is returned.
 */
function slabOf(host: HTMLElement, place: Readonly<Record<string, string>>, background: string, corners: readonly string[], undo: (() => void)[]): HTMLElement {
  const outer = document.createElement("div");
  const inner = document.createElement("div");
  outer.setAttribute("data-list-ground", "");
  outer.setAttribute("aria-hidden", "true");
  const [a, b, c, d] = corners;
  dress(outer, { position: "absolute", zIndex: "-2", pointerEvents: "none", overflow: "hidden", borderRadius: `${a} ${b} 0 0`, ...place });
  dress(inner, { height: "100%", background, borderRadius: `0 0 ${c} ${d}` });
  outer.append(inner);
  host.append(outer);
  undo.push(() => outer.remove());
  return inner;
}

const isGrowing = (values: readonly number[]): boolean => values.every((value, i) => !i || value > values[i - 1]!);

export function attachListMotion(options: ListMotionOptions = {}): ListMotionController {
  let run: Run | undefined;
  let snapshot: Snapshot | undefined;
  let frame = 0;
  const isCalm = calmer();
  let isGone = false;
  listen();

  const now = (): number => {
    const time = run?.clock?.currentTime;
    return typeof time === "number" ? time : 0;
  };

  /** The page as if nothing moved. Boxes of rows that left stay for the next flight. */
  const clear = (): void => {
    if (!run) return;
    for (const animation of run.animations) {
      animation.onfinish = null;
      animation.cancel();
    }
    undoAll(run.undo);
    run = undefined;
    cancelAnimationFrame(frame);
    frame = 0;
    removeEventListener("scroll", onScroll, true);
  };

  const finish = (): void => {
    const last = run;
    clear();
    for (const slot of [...(last?.slots ?? []), ...(last?.pale ?? [])]) slot.box?.remove();
  };

  /** The rows as the eye sees them now. */
  const look = (change: RowsChange): Snapshot => {
    const { rows } = change;
    measureIn(rows);
    const top = originOf(rows);
    const { scroller, ...cut } = bandOf(rows.localName === "tbody" ? rows.parentElement : rows);
    const band = relative(cut, top);
    const all = rowsIn(rows);
    const loose = new Set(all.map(keyOf).filter(isLoose));
    let slots: Slot[];
    let pale: Slot[] = [];
    const { frame } = options;
    const inner = frame === undefined ? cardsOf(rows) : frame?.contains(rows) ? [frame, ...cardsOf(frame.parentElement)] : [];
    const cards = inner.map((card) => {
      const rect = rectOf(card);
      return { card, rect, upper: still(rect.top - top), lower: still(rect.bottom - top) };
    });
    if (run) {
      const ms = now();
      const last = run;
      const go = (slot: Slot): Slot => ({ ...slot, ...stateAt(slot, ms), delay: Math.max(0, slot.delay - ms) });
      const reach = { top: Math.min(band.top, last.band.top), bottom: Math.max(band.bottom, last.band.bottom) };
      slots = last.slots.map(go).filter((slot) => touches(reach, slot.at[0], Math.max(1, slot.h - slot.at[1])));
      pale = last.pale.map(go).filter((slot) => slot.at[2] < 0.98);
      for (const { card, upper, lower, top: cardTop } of last.edges) {
        const now = cards.find((other) => other.card === card);
        if (!now) continue;
        // The rows may have been scrolled in the card since then.
        const drift = top - last.origin - (now.rect.top - cardTop);
        if (upper) now.upper = shifted(stateAt(upper, ms), -drift);
        if (lower) now.lower = shifted(stateAt(lower, ms), -drift);
      }
    } else {
      slots = seenIn(rows, band, all).map((row) => ({
        ...row,
        ...still(row.y),
        to: [row.y, 0, 0] as Point,
        pull: PULL,
        delay: 0,
        isLeaving: false,
        cut: 0.5,
        rim: rimOf(row.el),
      }));
    }
    const first = slots.find((slot) => !slot.isLeaving && !slot.box);
    return {
      change,
      from: change.from ?? all.map((el) => ({ key: keyOf(el) })),
      top,
      band,
      slots,
      pale,
      loose,
      cards,
      neighbours: reducesMotion() ? [] : neighboursOf(cards[0]?.card ?? rows, run?.followers, run ? now() : 0),
      columns: columnsOf(rows),
      holderHeight: (scroller ?? cards[0]?.card)?.offsetHeight ?? 0,
      first: first && { el: first.el, y: first.y },
      isAllowed: true,
      isAsked: true,
      copies: new Map(),
    };
  };

  const keepCopies = ({ slots, copies, isAllowed }: Snapshot, { rows, from, to }: RowsChange): void => {
    if (!isAllowed || (to && from === to) || reducesMotion()) return;
    // A virtualized list may take any row out of the page.
    const isWindow = !!rows.firstElementChild?.hasAttribute("data-rv-view");
    // A list that does not say what stays: a row is emptied when it goes, afterwards there is nothing left to show.
    const there = to && placesOf(to, new Set(slots.map((slot) => slot.key)));
    for (const { key, el } of slots) {
      if (copies.has(key) || !el.isConnected || !rows.contains(el) || (there && ((there.has(key) && !isWindow) || isLoose(key)))) continue;
      const copy = copyOf(el);
      if (copy) copies.set(key, copy);
    }
  };

  const before = (change: RowsChange): void => {
    if (snapshot) {
      keepCopies(snapshot, change);
      // More than one round in the same task: from the first to the last.
      snapshot.change = { ...snapshot.change, to: change.to };
      if (change.isQuick || options.isDisabled || isDropped()) snapshot.isAllowed = false;
      return;
    }
    const isScroll = !!change.from && change.from === change.to;
    if (isGone || (isScroll && !run) || !isBrowser()) return;
    if (!change.rows.isConnected || typeof change.rows.animate !== "function") return;
    let isAllowed = !options.isDisabled && !change.isQuick && !isDropped() && !document.hidden;
    const asked = isScroll || isAsked();
    if (!isCalm(asked)) isAllowed = false;
    if (!isAllowed && !run) return;
    snapshot = look(change);
    snapshot.isAllowed = isAllowed;
    snapshot.isAsked = asked;
    keepCopies(snapshot, change);
    atOnce(change.rows, play);
  };

  /** Where the browser keeps the first row in view in place when rows above it come or go, it does that later, on its own. Do it now. */
  const keepPlace = (last: Snapshot, scroller: HTMLElement | null): void => {
    const { first } = last;
    const box = scroller ?? (document.scrollingElement as HTMLElement | null);
    if (!first?.el.isConnected || !box || box.scrollTop <= 0 || !CSS.supports("overflow-anchor", "auto")) return;
    for (let el: HTMLElement | null = first.el; el; el = el.parentElement) if (getComputedStyle(el).overflowAnchor === "none") return;
    const way = rectOf(first.el).top - (last.top + first.y);
    if (Math.abs(way) > 0.5) box.scrollTop += scroller ? way : way * windowScale();
  };

  const play = (): void => {
    const last = snapshot;
    snapshot = undefined;
    if (!last || isGone) return;
    const { change } = last;
    const { rows } = change;
    const isScroll = !!change.from && change.from === change.to;
    const wasSort = !!run?.isSort;
    const wasNew = run?.isNew;
    const oldPale = last.pale;
    const oldBoxes = new Set([...last.slots, ...last.pale, ...(run?.slots ?? []), ...(run?.pale ?? [])].flatMap((slot) => slot.box ?? []));
    clear();
    for (const slot of last.slots) if (!slot.box && !isThere(slot.el)) slot.el = last.copies.get(slot.key) ?? slot.el;
    const drop = (): void => {
      for (const box of oldBoxes) box.remove();
    };
    if (!last.isAllowed || !rows.isConnected || !rows.getClientRects().length) return drop();
    measureIn(rows);
    // Somebody else moves the card just now: it opens or closes.
    if (last.cards.some(({ card }) => card.getAnimations().some((animation) => animation.playState === "running" && !(animation instanceof CSSTransition))))
      return drop();

    const elements = rowsIn(rows);
    const to: RowOrder = change.to ?? elements.map((el) => ({ key: keyOf(el) }));
    const isIn = (order: Map<string, number>, key: string, isThere: boolean): boolean => order.has(key) || (isLoose(key) && isThere);
    const known = new Map(last.slots.map((slot) => [slot.key, slot]));

    const { scroller, ...cut } = bandOf(rows.localName === "tbody" ? rows.parentElement : rows);
    let seen = seenIn(rows, relative(cut, originOf(rows)), elements);
    const keys = new Set([...known.keys(), ...seen.map((row) => row.key)]);
    const were = placesOf(last.from, keys);
    const are = placesOf(to, keys);
    const connected = new Set(elements.map(keyOf));
    const existed = (key: string): boolean => isIn(were, key, last.loose.has(key));
    const exists = (key: string): boolean => isIn(are, key, connected.has(key));

    const order = (row: { key: string }): number => are.get(row.key) ?? Infinity;
    const isSort = ((): boolean => {
      if (isScroll) return false;
      const both = [...keys].filter((key) => were.has(key) && are.has(key) && !known.get(key)?.isLeaving);
      return !isGrowing(both.sort((a, b) => are.get(a)! - are.get(b)!).map((key) => were.get(key)!));
    })();

    if (isScroll ? !seen.some((row) => known.has(row.key)) : isReplaced()) return drop();
    function isReplaced(): boolean {
      const rowsBefore = last!.slots.filter((slot) => !isLoose(slot.key));
      const rowsAfter = seen.filter((row) => !isLoose(row.key));
      // The first rows of all, or another page of them: that is another list. Rows that go and leave nothing behind close, and those a
      // filter lets in again after its "nothing found" open.
      if (!rowsBefore.length) return !last!.slots.length || !last!.isAsked || !isTyping();
      // One for one: the last row and the line that says there is none.
      if (last!.isAsked && !isTyping() && isSingle(last!.from) && isSingle(to)) return false;
      return rowsAfter.length > 0 && !rowsBefore.some((slot) => exists(slot.key)) && !rowsAfter.some((row) => existed(row.key));
    }

    if (!isSort && !isScroll && last.slots[0] && !last.slots[0].isLeaving) {
      const top = originOf(rows);
      keepPlace(last, scroller);
      if (originOf(rows) !== top) seen = seenIn(rows, relative(cut, originOf(rows)), elements);
    }
    const top = originOf(rows);
    const band = relative(cut, top);
    // Old places as the eye saw them, also when the list itself has moved.
    const shift = isScroll ? 0 : last.top - top;
    const seenBefore = { top: last.band.top + shift, bottom: last.band.bottom + shift };
    const move = <T extends State>(state: T): T => shifted(state, shift);
    /** Rows of this change share one pull, or they would not touch on the way. */
    const pull = last.isAsked && isTyping() ? TYPING_PULL : PULL;
    const old = last.slots.map(move);
    const undo: (() => void)[] = [];
    const style: SetStyle = stylist(undo);

    if (!last.isAsked)
      for (const { key, el } of seen)
        if (!isLoose(key) && !existed(key)) {
          el.setAttribute("data-list-new", "");
          setTimeout(() => el.removeAttribute("data-list-new"), NEW);
        }

    if (reducesMotion()) {
      drop();
      const moved = seen.filter((row) => !existed(row.key) || (isSort && Math.abs((known.get(row.key)?.y ?? Infinity) + shift - row.y) > 1));
      for (const { el, key } of moved) el.animate([{ opacity: existed(key) ? 0.4 : 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
      return;
    }

    const fresh = (row: Seen, state: State): Slot => ({
      ...row,
      ...state,
      to: [row.y, 0, 0],
      pull,
      delay: 0,
      isLeaving: false,
      cut: 0.5,
      rim: rimOf(row.el),
    });
    const pale: Slot[] = oldPale.map(move).map((slot) => ({ ...slot, to: [slot.at[0], slot.at[1], 1], delay: isScroll ? slot.delay : 0 }));
    const fade = (slot: Slot, el: HTMLElement | null, delay: number): void => {
      if (el || slot.box) pale.push({ ...slot, el: el ?? slot.el, isLeaving: true, speed: STILL, to: [slot.at[0], slot.at[1], 1], pull: PALE_PULL, delay });
    };
    const height = seen.length ? seen.reduce((sum, row) => sum + row.room, 0) / seen.length : (old[0]?.room ?? 0);
    const slots = isSort ? sorted() : isScroll && wasSort ? goingOn() : tiled();

    /** A scroll in the middle of a sort: whoever is on the way goes on, whoever comes into view is there. */
    function goingOn(): Slot[] {
      const bySeen = new Map(seen.map((row) => [row.key, row]));
      const kept = old.filter((slot) => !slot.isLeaving && (bySeen.has(slot.key) || !slot.box)).map((slot) => ({ ...slot, ...bySeen.get(slot.key) }));
      const mine = new Set(kept.map((slot) => slot.key));
      const others = seen.filter((row) => !mine.has(row.key)).map((row) => fresh(row, still(row.y)));
      return [...kept, ...others].sort((a, b) => order(a) - order(b) || 0);
    }

    /** Rows that touch, and go on touching. */
    function tiled(): Slot[] {
      const bySeen = new Map(seen.map((row) => [row.key, row]));
      const kept: Slot[] = [];
      let place = -1;
      old.forEach((slot, i) => {
        const row = bySeen.get(slot.key);
        if (!row && !exists(slot.key)) return;
        if (slot.isLeaving) {
          // It comes back. Where others have taken its turn it opens at its new place, and the old one goes on closing.
          const next = old.slice(i + 1).find((other) => !other.isLeaving && exists(other.key));
          if (!row || order(row) < place || (next && order(row) > order(next))) return;
        }
        place = order(slot);
        // A row that has grown shows what is new from its lower edge on.
        const more = row ? Math.max(0, row.h - slot.h) : 0;
        if (row && slot.box) (slot.box.remove(), oldBoxes.delete(slot.box));
        kept.push({
          ...slot,
          ...(row && { ...row, rim: rimOf(row.el), box: undefined }),
          at: more > 0.5 ? [slot.at[0], slot.at[1] + more, slot.at[2]] : slot.at,
          cut: more > 0.5 ? 0 : slot.cut,
          isLeaving: false,
        });
      });
      const mine = new Set(kept.map((slot) => slot.key));
      const unknown = new Set<Slot>();
      const list = [...kept];
      for (const row of seen) {
        if (mine.has(row.key)) continue;
        const slot = fresh(row, { at: [0, existed(row.key) ? 0 : row.room, 0], speed: STILL });
        unknown.add(slot);
        list.push(slot);
      }
      // Rows without a key stand at the end.
      list.sort((a, b) => order(a) - order(b) || 0);
      // A row that closes stays behind the one it stood behind.
      let after: Slot | undefined;
      old.forEach((slot, i) => {
        let mate = list.find((other) => other.key === slot.key && !other.isLeaving && !unknown.has(other));
        if (!mate) {
          mate = { ...slot, isLeaving: true };
          const next = after ? undefined : old.slice(i + 1).find((other) => mine.has(other.key));
          list.splice(after ? list.indexOf(after) + 1 : next ? list.findIndex((other) => other.key === next.key) : 0, 0, mate);
        }
        after = mate;
      });

      // Where they come from. A row nobody has seen yet is right after (before) its neighbour, and when it is one of those that are
      // just opening, as far open as they are.
      const open = (slot: Slot, near: Slot): void => {
        if (!existed(slot.key) || !wasNew?.(slot.key)) return;
        const share = near.isLeaving || !wasNew(near.key) ? 0 : slot.room / near.room;
        slot.at = [0, near.at[1] * share, 0];
        slot.speed = [0, near.speed[1] * share, 0];
      };
      const start = list.findIndex((slot) => !unknown.has(slot));
      let isPushed = false;
      for (let i = start + 1; i < list.length; i++) {
        const slot = list[i]!;
        const near = list[i - 1]!;
        const isUnknown = unknown.has(slot);
        if (isUnknown) open(slot, near);
        if (isUnknown || isPushed) {
          slot.at = [near.at[0] + near.room - near.at[1], slot.at[1], slot.at[2]];
          slot.speed = [near.speed[0] - near.speed[1], slot.speed[1], slot.speed[2]];
        }
        if (isUnknown && slot.room - slot.at[1] > 0.5) isPushed = true;
      }
      for (let i = start - 1; i >= 0; i--) {
        const slot = list[i]!;
        const near = list[i + 1]!;
        open(slot, near);
        slot.at = [near.at[0] - slot.room + slot.at[1], slot.at[1], 0];
        slot.speed = [near.speed[0] + slot.speed[1], slot.speed[1], 0];
      }
      if (isScroll) {
        // Out of the picture by now.
        const isOut = (slot: Slot): boolean => !bySeen.has(slot.key) && !touches(band, slot.at[0], slot.h - slot.at[1]);
        while (list.length && isOut(list[0]!)) list.shift();
        while (list.length && isOut(list.at(-1)!)) list.pop();
      }

      // Where they go. What is pushed out of the picture stops right behind it.
      const from = Math.max(
        0,
        list.findIndex((slot) => !slot.isLeaving && bySeen.has(slot.key)),
      );
      const base = seen.length ? list[from]!.y : 0;
      let y = base;
      for (let i = from; i < list.length; i++) {
        const slot = list[i]!;
        if (slot.isLeaving) slot.to = [y, slot.room, 0];
        else {
          if (bySeen.has(slot.key)) y = slot.y;
          slot.to = [y, 0, 0];
          y += slot.room;
        }
      }
      y = base;
      for (let i = from - 1; i >= 0; i--) {
        const slot = list[i]!;
        if (!slot.isLeaving) y -= slot.room;
        slot.to = [y, slot.isLeaving ? slot.room : 0, 0];
      }
      for (const slot of list) {
        slot.pull = pull;
        slot.delay = 0;
        slot.isOnTop = false;
        // Pushed out, and still in the page: its own place is somewhere down there.
        if (!slot.isLeaving && !bySeen.has(slot.key) && slot.el.isConnected && !slot.box) slot.y = rectOf(slot.el).top - top;
      }
      return list;
    }

    /**
     * Rows that rise fly, on top, the first one first. If all of them flew they would pile up in the middle and leave the card empty: a row
     * that falls far is already there where the others left, and a picture of it waits at its old place until something covers it. One step
     * down slides. When more rows come from above than from below, the same thing upside down.
     */
    function sorted(): Slot[] {
      const list: Slot[] = [];
      const guide = old.find((slot) => were.has(slot.key));
      const origin = new Map<Slot, { y: number; isSeen: boolean; rim: Rim }>();
      for (const row of seen) {
        const slot = old.find((other) => other.key === row.key);
        const isKnown = slot || (guide && were.has(row.key));
        const y = slot ? slot.at[0] : isKnown ? guide!.at[0] + (were.get(row.key)! - were.get(guide!.key)!) * height : row.y;
        const next = fresh(row, slot ? { at: [y, slot.isLeaving ? 0 : slot.at[1], slot.at[2]], speed: slot.speed } : still(y));
        next.pull = SORT_PULL;
        list.push(next);
        if (isKnown) origin.set(next, { y, isSeen: !!slot && touches(seenBefore, y, slot.h), rim: slot?.rim ?? next.rim });
      }
      const way = (slot: Slot): number => (origin.has(slot) ? origin.get(slot)!.y - slot.y : 0);
      const many = (side: number): number => list.filter((slot) => way(slot) * side > 1.5 * slot.h).length;
      const side = many(-1) > many(1) ? -1 : 1;
      const rising = list.filter((slot) => way(slot) * side > 0.5);
      if (side < 0) rising.reverse();
      const covers = (y: number): boolean => rising.some((slot) => Math.abs(slot.y - y) < slot.h / 2);
      // One row has moved and the others make room: they do that together.
      const isOne = rising.every((slot) => Math.abs(way(slot) - way(rising[0]!)) < 1);
      const picture = (slot: Slot, isCovered: boolean): void => {
        const was = origin.get(slot)!;
        if (was.isSeen) fade({ ...slot, at: [was.y, slot.at[1], slot.at[2]], y: was.y, rim: was.rim, box: undefined }, copyOf(slot.el), isCovered ? 130 : 0);
      };
      rising.forEach((slot, i) => {
        const was = origin.get(slot)!;
        const y =
          side > 0
            ? Math.min(was.y, slot.y + REACH * slot.h, Math.max(band.bottom, slot.y))
            : Math.max(was.y, slot.y - REACH * slot.h, Math.min(band.top - slot.h, slot.y));
        const isMoving = Math.abs(slot.speed[0]) > 8;
        if (Math.abs(y - was.y) > 0.5) {
          picture(slot, true);
          slot.at = [y, slot.at[1], touches(band, y, slot.h - 1) ? 1 : slot.at[2]];
          slot.speed = STILL;
        }
        slot.isOnTop = true;
        if (!isOne && !isMoving) slot.delay = Math.min(LATEST, STEP * i);
      });
      for (const slot of list) {
        if (origin.has(slot) && way(slot) * side >= -1.5 * slot.h) continue;
        // From far away, or new.
        if (origin.has(slot)) picture(slot, covers(origin.get(slot)!.y));
        // Never over the header.
        slot.at = [slot.y - side * Math.min(slot.h * RISE, side > 0 ? slot.y : Infinity), 0, 1];
        slot.speed = STILL;
        slot.delay = 50;
      }
      const here = new Set(list.map((slot) => slot.key));
      for (const slot of old) {
        if (here.has(slot.key)) {
          if (slot.box) (slot.box.remove(), oldBoxes.delete(slot.box));
          continue;
        }
        if (!touches(seenBefore, slot.at[0], slot.h - slot.at[1])) continue;
        // Out of the picture, or gone.
        fade(slot, slot.box ? slot.el : slot.el.isConnected ? copyOf(slot.el) : slot.el, exists(slot.key) ? 110 : 0);
      }
      return list;
    }

    // The edges of the cards, and what stands between the rows and them.
    const tail = elements.findLast((element) => rectOf(element).height > 0);
    const rowsEnd = tail ? rectOf(tail).bottom - top : 0;
    const isInWindow = (y: number): boolean => y + top > 0 && y + top < windowHeight() + 1;
    const edges = last.cards.flatMap(({ card, upper: upperBefore, lower: lowerBefore }) => {
      if (!card.isConnected || !card.contains(rows)) return [];
      const rect = rectOf(card);
      const edge = (from: State, y: number): Flight | undefined => {
        const flight: Flight = { ...from, to: [y, 0, 0], pull: isSort ? SORT_PULL : pull, delay: 0 };
        return (isInWindow(from.at[0]) || isInWindow(y)) && !isAtRest(flight) ? flight : undefined;
      };
      const bottom = rect.bottom - top;
      const upper = edge(move(upperBefore), rect.top - top);
      let lower = edge(move(lowerBefore), bottom);
      if (!upper && !lower) return [];
      const inside = scroller && card.contains(scroller) ? scroller : null;
      /** From the last row to the lower edge. A list that scrolls in the card goes on below it. */
      const gap = bottom - rowsEnd + (inside ? scrollHeightOf(inside, rows) - inside.scrollTop - inside.clientHeight : 0);
      let floor = Infinity;
      const end = slots.at(-1);
      if (lower && end && !isSort) {
        const space = gap - (end.room - end.h);
        const from = end.at[0] + end.room - end.at[1] + space;
        const to = end.to[0] + end.room - end.to[1] + space;
        // The card is as high as it may be before or after: its edge waits for the last row, or stops before it.
        if (from > lower.at[0] + 0.5 || to > bottom + 0.5) {
          floor = Math.max(lower.at[0], bottom);
          lower = { ...lower, at: [from, 0, 0], speed: [end.speed[0] - end.speed[1], 0, 0], to: [to, 0, 0] };
        }
      }
      // How far it still goes with the speed it has.
      const hold = lower ? Math.max(0, Math.min(floor, lower.at[0]) - bottom + (Math.max(0, lower.speed[0]) / PULL) * 0.4) : 0;
      return [{ card, top: rect.top, upper, lower, floor, gap, hold }];
    });
    const hold = Math.max(0, ...edges.map((edge) => edge.hold));

    const around = followersOf(last.neighbours, rows);

    const flying = slots.filter((slot) => !isAtRest(slot));
    if (!flying.length && !pale.length && !edges.length) return drop();

    const table = rows.closest("table") ?? rows;
    const parent = table.parentElement!;
    const isStill = new Set(flying.filter((slot) => !slot.box && slot.el.isConnected && getComputedStyle(slot.el).position === "static"));
    /** Rows that carry the colour of the list themselves leave holes when they fade or fly: the same colour lies under them. */
    function paperOf(): { element: HTMLElement; bottom: number } | undefined {
      const cells = (row: Element | null | undefined): Element[] =>
        row ? (rows.localName === "tbody" && row.children.length ? [...row.children] : [row]) : [];
      // Rows with space between them have a colour each, and nothing under it.
      if (seen.some((row) => Math.abs(row.room - row.h) > 0.5)) return;
      const colours = seen.map((row) => getComputedStyle(cells(row.el)[0]!).backgroundColor);
      // Most of them: one may be chosen, or under the pointer.
      const colour = colours.find((one) => colours.filter((other) => other === one).length * 2 > colours.length) ?? "transparent";
      if (!isOpaque(colour)) return;
      const all = elements;
      const inside = rectOf(rows);
      const around = rectOf(parent);
      const from = Math.max(0, band.top - 1);
      const to = Math.min(inside.height, band.bottom + 1);
      if (to <= from) return;
      const isWhole = inside.height < band.bottom + 0.5;
      const left = getComputedStyle(rows).direction === "rtl" ? -1 : 0;
      const corner = (
        row: Element | undefined,
        side: 0 | -1,
        name: "borderTopLeftRadius" | "borderTopRightRadius" | "borderBottomRightRadius" | "borderBottomLeftRadius",
      ) => (row ? getComputedStyle(cells(row).at(side)!)[name] : "0px");
      const right = left ? 0 : -1;
      const first = from ? undefined : all[0];
      const last = isWhole ? all.at(-1) : undefined;
      const bottom = to + (isWhole ? hold : 0);
      makeRoom(parent, style);
      const element = slabOf(
        parent,
        {
          left: `${inside.left - around.left - parent.clientLeft + parent.scrollLeft}px`,
          top: `${top - around.top - parent.clientTop + parent.scrollTop + from}px`,
          width: `${inside.width}px`,
          height: `${bottom - from}px`,
        },
        colour,
        [
          corner(first, left, "borderTopLeftRadius"),
          corner(first, right, "borderTopRightRadius"),
          corner(last, right, "borderBottomRightRadius"),
          corner(last, left, "borderBottomLeftRadius"),
        ],
        undo,
      );
      return { element, bottom };
    }

    // Everything is added in one go, and after the list: an element that comes or goes before a long table makes the browser work out the
    // styles of all its rows again.
    const boxes: Slot[] = [...flying.filter((slot) => slot.box || !slot.el.isConnected), ...pale];
    const added = document.createDocumentFragment();
    let stage: HTMLElement | undefined;
    if (boxes.length) {
      const width = rectOf(rows.localName === "tbody" ? table : rows).width;
      for (const slot of boxes) {
        if (slot.box) oldBoxes.delete(slot.box);
        else slot.box = boxOf(slot, rows, last.columns);
        slot.box.setAttribute("data-list-leaving", pale.includes(slot) ? "picture" : "");
        dress(slot.box, { width: `${width}px` });
        added.append(slot.box);
      }
      if (getComputedStyle(rows).overflowY !== "visible") {
        // The list cuts its rows itself: the pictures lie beside it, and are cut at the same place.
        stage = document.createElement("div");
        stage.setAttribute("data-list-ground", "");
        stage.append(added);
        dress(stage, { position: "absolute", left: "0px", top: "0px", width: `${width}px`, overflow: "hidden", pointerEvents: "none" });
        added.append(stage);
        const dropped = stage;
        undo.push(() => dropped.remove());
      }
    }
    const paper = paperOf();
    if (boxes.length) {
      makeRoom(parent, style);
      // Under all rows, whether the table is a layer of its own or not: a neighbour covers what closes, a rising row the pictures. Not under
      // a list that has a colour itself.
      const level = [rows, table].some((element) => isOpaque(getComputedStyle(element).backgroundColor)) ? "0" : "-1";
      for (const slot of boxes) dress(slot.box!, { zIndex: level });
      const place = rectOf(rows);
      parent.append(added);
      if (stage) {
        dress(stage, { zIndex: level });
        const at = rectOf(stage);
        dress(stage, { left: `${place.left - at.left}px`, top: `${place.top - at.top}px`, height: `${place.height + hold}px` });
      }
      if (Math.abs(rectOf(rows).top - place.top) > 0.1) {
        // Rules for neighbours (`:last-child`, space between) see them: the rows go without a picture.
        for (const slot of boxes) slot.box!.remove();
        stage?.remove();
      } else layOver(boxes.map((slot) => ({ box: slot.box!, row: slot.el, left: place.left + slot.x, top })));
    }
    drop();

    const held =
      hold || edges.some(({ upper }) => upper && upper.at[0] < upper.to[0])
        ? holdRoom({ cards: edges.map((edge) => edge.card), rows, scroller, hold, scrollerHeight: last.holderHeight, isAlone: isAlone(), style })
        : undefined;

    const player = playerOf();
    const ground = groundOf(rows);
    let isOverGrown = false;
    /** The empty room above and below the words of a row that stays. */
    const insets = new Map<Slot, number>();
    const inset = (slot: Slot | undefined): number => {
      if (!slot) return Infinity;
      if (!insets.has(slot)) insets.set(slot, slot.el.isConnected ? insetOf(slot.el) : 0);
      return insets.get(slot)!;
    };
    const goneAt = (slot: Slot): number => {
      const i = slots.indexOf(slot);
      const near = Math.min(
        inset(slots.slice(0, Math.max(0, i)).findLast((other) => !other.isLeaving)),
        inset(slots.slice(i + 1).find((other) => !other.isLeaving)),
      );
      return Math.min(slot.h * GONE_LAST, Math.max(slot.h * GONE_FIRST, 2 * (inset(slot) + near)));
    };
    const poses = [...flying, ...pale].map((slot) => {
      const { h, room, cut: share } = slot;
      const home = slot.box ? 0 : slot.y;
      const hasCut = slot.at[1] > 0.05 || slot.to[1] > 0.05 || Math.abs(slot.speed[1]) > 1;
      const hasFade = hasCut || slot.at[2] > 0 || slot.to[2] > 0;
      // A row that has grown was there before.
      const gone = hasCut && share ? goneAt(slot) : 0;
      // What it looks like at rest stays in: a row that cannot be used is pale, one that is placed with a transform has it.
      const { opacity, transform } = getComputedStyle(slot.box ?? slot.el);
      const rest = transform === "none" ? "" : ` ${transform}`;
      const light = Number(opacity);
      return ([y, c, f]: Point): Keyframe => {
        const closed = Math.min(room, Math.max(0, c));
        const frame: Keyframe = { transform: `translateY(${(y - home - closed * share).toFixed(2)}px)${rest}` };
        if (hasFade) frame.opacity = light * (gone ? Math.max(0, 1 - closed / gone) : 1) * Math.min(1, Math.max(0, 1 - f));
        return frame;
      };
    });
    [...flying, ...pale].forEach((slot, i) => {
      if (!slot.box) {
        if (isStill.has(slot)) style(slot.el, "position", "relative");
        style(slot.el, "z-index", slot.isOnTop ? "2" : "1");
      }
      // Nothing of what is under it shows through: of a row it flies over, or of a row above that has grown.
      if ((slot.isOnTop || isOverGrown) && !slot.box) style(slot.el, "background-color", ground);
      if (!slot.cut && (slot.at[1] > 0.05 || slot.to[1] > 0.05)) isOverGrown = true;
      player.start([slot.box ?? slot.el], slot, poses[i]!);
    });
    // The mark under the pointer (`row-mark`) stays with a row that keeps its place in the list: when the list itself moves, so does the mark.
    const markTop = rows.dataset.rowMark === "on" ? parseFloat(rows.style.getPropertyValue("--rv-row-mark-top")) + rows.clientTop : NaN;
    const marked = flying.find((slot) => !slot.isLeaving && Math.abs(slot.y - markTop) < 1 && Math.abs((known.get(slot.key)?.y ?? NaN) - slot.y) < 1);
    if (marked) player.start([rows], marked, ([y]) => ({ transform: `translateY(${(y - marked.y).toFixed(2)}px)` }), "::before");
    if (paper && edges[0]?.lower) {
      const { lower, floor, gap } = edges[0];
      player.start([paper.element], lower, ([y]) => ({ transform: `translateY(${Math.min(0, Math.min(floor, y) - gap - paper.bottom).toFixed(2)}px)` }));
    }
    // The card is as high as it was: what stands in it below the rows still follows them.
    const [first] = last.cards;
    const end = slots.at(-1);
    if (
      first &&
      end &&
      !isSort &&
      first.card !== rows &&
      first.card.contains(rows) &&
      !isWithin(scroller, first.card) &&
      !edges.some((edge) => edge.card === first.card && edge.lower)
    ) {
      const lower: Flight = {
        ...end,
        at: [end.at[0] + end.room - end.at[1], 0, 0],
        speed: [end.speed[0] - end.speed[1], 0, 0],
        to: [end.to[0] + end.room - end.to[1], 0, 0],
      };
      if (!isAtRest(lower)) moveAround({ card: first.card, inner: rows, origin: top, upper: undefined, lower, floor: Infinity, held: undefined, player });
    }
    edges.forEach(({ card, upper, lower, floor }, i) =>
      moveCard({ card, inner: i ? undefined : rows, rows, origin: top, upper, lower, floor, held, player, style, undo }),
    );
    const waits = edges[0]?.lower && edges[0].floor < Infinity ? { flight: edges[0].lower, floor: edges[0].floor } : undefined;
    const followers = around.start(player, { pull: isSort ? SORT_PULL : pull, delay: 0 }, waits);
    let listed: Set<string> | undefined;
    const isNew = (key: string): boolean => {
      if (wasNew?.(key)) return true;
      if (isLoose(key)) return !last.loose.has(key);
      if (!listed) for (const row of ((listed = new Set()), last.from)) listed.add(String(row.key));
      return !listed.has(key);
    };
    run = {
      slots,
      pale,
      edges,
      followers,
      origin: top,
      isNew: isScroll && wasNew ? wasNew : isNew,
      isSort: isSort || (isScroll && wasSort),
      band,
      clock: player.clock,
      animations: player.animations,
      undo,
    };
    if (player.longest) player.longest.onfinish = finish;
    addEventListener("scroll", onScroll, { capture: true, passive: true });
    undo.push(onNewWidth(finish));
    const unwatch = onOtherSide(rows, finish);
    if (unwatch) undo.push(unwatch);
  };

  /** Rows that come into view next to moving ones move with them. */
  const onScroll = (): void => {
    if (!frame) frame = requestAnimationFrame(rescan);
  };
  let list: Pick<RowsChange, "rows" | "to"> | undefined;
  const rescan = (): void => {
    frame = 0;
    if (!run || snapshot || !list) return;
    const { rows, to } = list;
    const order = to ?? rowsIn(rows).map((el) => ({ key: keyOf(el) }));
    before({ rows, from: order, to: order });
  };

  return {
    before(change) {
      list = { rows: change.rows, to: change.to };
      before(change);
    },
    finish,
    get isMoving() {
      return run !== undefined;
    },
    destroy() {
      isGone = true;
      snapshot = undefined;
      finish();
    },
  };
}

const relative = (band: Band, top: number): Band => ({ top: band.top - top, bottom: band.bottom - top });
const shifted = <T extends State>(state: T, by: number): T => ({ ...state, at: [state.at[0] + by, state.at[1], state.at[2]] as Point });

const rimOf = (el: HTMLElement): Rim => ({ isFirst: !el.previousElementSibling, isLast: !el.nextElementSibling });
