import { clamp } from "../gestures/index.tsx";
import type { Copy } from "./measure.ts";
import { isVisible, mostVisible, seenCopies } from "./seen-items.ts";
import { plus, still, times, track } from "./tracks.ts";
import type { Num } from "./tracks.ts";
import type { Box, Going, GoingCopy, Rect, Seen, SeenCopy, SeenItem, SeenSize } from "./types.ts";

/** Size of something that is about to arrive. */
const SMALL = 0.55;
/** Size of something that has left. */
const LEFT = 0.72;
/** Frames before the first arrival: 40 ms. */
const FIRST = 2.4;
/** Frames between two arrivals: 34 ms. */
const NEXT = 2;
/** By this frame the picture on top has covered the one below. */
const COVERED = 12;

/** Two numbers, across and down. */
type Pair = [number, number];

/** An item that was seen, and where it goes. */
interface Trip {
  /** What shows of it now. */
  item: SeenItem;
  /** The copy it turns into, or the one that leaves. */
  copy: Copy;
  /** Where the copy ends: another place than its own when it leaves. */
  goal: Copy;
  /** The edge it rides with, across and down. */
  hang: Pair;
  /** Nothing in the next scene has its name. */
  isLeaving: boolean;
  /** How far the edges of the box around are from where they end. */
  away: readonly [Num, Num];
}

/** How the copy that shows now and the next one are related. */
interface Likeness {
  /** The copy that shows most now. */
  lead: SeenCopy;
  /** The very same element, so it is as large as it was drawn. */
  isItself: boolean;
  /** A box that gets another form or color, while its items go on. */
  isStretched: boolean;
  /** Both show the same, so the next copy takes over at once. */
  isSame: boolean;
  /** One picture turns into another one. */
  isPicture: boolean;
}

/** Tells whether `a` is painted before `b`, so under it. */
export const isBefore = (a: Node, b: Node): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/** The point (start, middle, end) that has the shortest way. */
export const steadiest = (way: (anchor: number) => number): number =>
  [0.5, 0, 1].reduce((best, each) => (Math.abs(way(each)) < Math.abs(way(best)) - 0.5 ? each : best));

/** Springs for a box that ends with the size and radius of `to`. */
export const boxTracks = (w: Num, h: Num, r: Num, to: Pick<Rect, "w" | "h" | "r">): Box => ({
  w: track("width", w, to.w),
  h: track("height", h, to.h),
  r: track("radius", r, to.r),
  width: to.w,
  height: to.h,
});

/** Where a copy sits in its box, `0` start to `1` end. */
const hangOf = (copy: Copy, { width, height }: Box): Pair => [
  width ? clamp((copy.x + copy.w / 2) / width, 0, 1) : 0.5,
  height ? clamp((copy.y + copy.h / 2) / height, 0, 1) : 0.5,
];

/** Something new grows into place. `order` counts the arrivals, they come one after another. */
function arrive(copy: Copy, box: Box, order: number): Going {
  const delay = FIRST + NEXT * order;
  const x = copy.x + copy.w / 2;
  const y = copy.y + copy.h / 2;
  return {
    key: copy.key,
    anchor: [0.5, 0.5],
    hang: hangOf(copy, box),
    x: track("x", still(x), x),
    y: track("y", still(y), y),
    main: copy,
    scale: track("scale", still(1), 1),
    copies: [
      {
        copy,
        opacity: track("opacity", still(0), 1, delay),
        arrival: track("arrival", still(SMALL), 1, delay),
        share: 1,
      },
    ],
    children: [],
  };
}

/** Compares what shows of an item with the copy it turns into. */
function compare({ item, copy, isLeaving }: Trip): Likeness {
  const lead = mostVisible(item.copies);
  const from = lead.copy;
  const isBox = copy.isBox && from.isBox;
  const isSkewed = Math.abs(item.w[0] / copy.w - item.h[0] / copy.h) > 0.02;
  const isRecolored = !isLeaving && from.color !== copy.color;
  const isStretched = isBox && (item.isStretched || isSkewed || isRecolored);
  const isSame = isStretched || from.element === copy.element || from.signature === copy.signature;
  return {
    lead,
    isItself: from.element === copy.element && !item.isStretched,
    isStretched,
    isSame,
    isPicture: !isSame && copy.isPicture && from.isPicture,
  };
}

/** Way of the place of an item: the point that moves least, without the share its edge brings along. */
function planPlace({ item, copy, goal, hang, isLeaving, away }: Trip, isItself: boolean) {
  /** Where a point of the item is now, across or down. */
  const from = (axis: 0 | 1, anchor: number): Num => {
    const point = axis ? plus(item.y, item.h, anchor) : plus(item.x, item.w, anchor);
    return plus(point, times(away[axis], hang[axis]), -1);
  };
  /** Where the same point ends. */
  const to = (axis: 0 | 1, anchor: number): number =>
    axis ? goal.y + anchor * goal.h : goal.x + anchor * goal.w;
  /** The point with the shortest way, or the middle of what leaves. */
  const pick = (axis: 0 | 1): number =>
    isLeaving ? 0.5 : steadiest((anchor) => from(axis, anchor)[0] - to(axis, anchor));
  // The very same element with other words in it, or one line more: its words begin where they began.
  const anchor: Pair = isItself && !isLeaving ? [copy.isRtl ? 1 : 0, 0] : [pick(0), pick(1)];
  return {
    anchor,
    x: track("x", from(0, anchor[0]), to(0, anchor[0])),
    y: track("y", from(1, anchor[1]), to(1, anchor[1])),
  };
}

/** Size an item starts with, compared to the copy it turns into. */
function ratioOf({ item, copy }: Trip, { lead, isItself, isSame }: Likeness): Num {
  if (isItself) return lead.ratio;
  const from = lead.copy;
  // Things of one form are matched by width, everything else by height: a line of text keeps the size of its letters.
  const isAlike = isSame && Math.abs((from.w * copy.h) / (from.h * copy.w) - 1) < 0.15;
  return isAlike ? times(item.w, 1 / copy.w) : times(item.h, 1 / copy.h);
}

/** The copy that stays, or the one that leaves. */
function mainCopy({ item, copy, isLeaving }: Trip, { lead, isSame }: Likeness): GoingCopy {
  const seen = isSame ? lead : item.copies.find((each) => each.copy.element === copy.element);
  return {
    copy,
    opacity: track(isLeaving ? "leaving" : "opacity", seen?.opacity ?? still(0), isLeaving ? 0 : 1),
    arrival: track("arrival", seen?.arrival ?? still(1), isLeaving ? LEFT : 1),
    share: 1,
  };
}

/** The copies that were on screen and are not the main one: they fade out. */
function otherCopies(
  { item, copy, isLeaving }: Trip,
  likeness: Likeness,
  main: GoingCopy,
  ratio: Num,
): GoingCopy[] {
  const { lead, isStretched, isSame, isPicture } = likeness;
  const others = item.copies.filter((each) => each.copy.element !== copy.element);
  // The others of a box stay: their items are still on their way out.
  if (isStretched) return others.map((each) => ({ ...main, copy: each.copy }));
  const isUnder = isPicture && isBefore(lead.copy.element, copy.element);
  return others
    .filter((each) => !isSame || each !== lead)
    .map((each) => ({
      copy: each.copy,
      opacity:
        isUnder && each === lead
          ? track("covered", each.opacity, 0, COVERED)
          : track("opacity", each.opacity, 0),
      arrival: track("arrival", each.arrival, isLeaving ? LEFT : 1),
      share: ratio[0] / each.ratio[0],
    }));
}

/** An item that was seen goes to its next place, and turns into its next copy. */
function travel(trip: Trip): Going {
  const { item, copy, hang } = trip;
  const likeness = compare(trip);
  const { lead, isItself, isStretched, isSame, isPicture } = likeness;
  const ratio = ratioOf(trip, likeness);
  const main = mainCopy(trip, likeness);
  // One picture turns into another without the background shining through: only the upper one fades.
  if (isPicture && !isBefore(lead.copy.element, copy.element)) main.opacity = track("opacity", still(1), 1);
  const next: Going = {
    key: copy.key,
    hang,
    ...planPlace(trip, isItself),
    main: copy,
    copies: [main, ...otherCopies(trip, likeness, main, ratio)],
    children: [],
  };
  if (isStretched) {
    next.box = boxTracks(item.w, item.h, item.r, copy);
    const inside = item.isStretched ? item.children : seenCopies(lead.copy.children, lead.ratio[0]);
    next.children = planItems(inside, copy.children, item, next.box);
    return next;
  }
  next.scale = track("scale", ratio, 1);
  const corner = item.r[0] / Math.max(0.01, ratio[0]);
  if ((isSame || isPicture) && Math.abs(corner - copy.r) > 1) next.corner = corner;
  return next;
}

/** Something without a counterpart is drawn into the edge it sits near. */
function leave(item: SeenItem, size: SeenSize, box: Box, away: Trip["away"]): Going {
  const { copy } = mostVisible(item.copies);
  const hang: Pair = [
    clamp((item.x[0] + item.w[0] / 2) / Math.max(1, size.w[0]), 0, 1),
    clamp((item.y[0] + item.h[0] / 2) / Math.max(1, size.h[0]), 0, 1),
  ];
  const goal = { ...copy, x: hang[0] * box.width - copy.w / 2, y: hang[1] * box.height - copy.h / 2 };
  return travel({ item, copy, goal, hang, isLeaving: true, away });
}

/**
 * Plans everything inside of one box. `target` is what is in the box at the end, nothing when the box itself goes.
 * `size` is the box as it is now.
 */
export function planItems(seen: Seen, target: Copy[], size: SeenSize, box: Box): Going[] {
  const away = [plus(size.w, still(-box.width)), plus(size.h, still(-box.height))] as const;
  let order = 0;
  const staying = [...target]
    .sort((a, b) => a.x + a.y - b.x - b.y)
    .map((copy) => {
      const item = seen.get(copy.key);
      if (!item || !isVisible(item)) return arrive(copy, box, order++);
      return travel({ item, copy, goal: copy, hang: hangOf(copy, box), isLeaving: false, away });
    });
  const leaving = [...seen]
    .filter(([key, item]) => isVisible(item) && !target.some((copy) => copy.key === key))
    .map(([, item]) => leave(item, size, box, away));
  return [...staying, ...leaving];
}
