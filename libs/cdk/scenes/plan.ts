// From what is seen now to what the next scene looks like: which tracks run, and how every element is drawn from them.
//
// - A shape keeps the edge that moves least in place and grows from there.
// - An item belongs to the edge it sits near (`hang`): when the shape swings past its size, the item rides along.
// - The same name in both scenes is one thing that travels. Shows it the same, the new copy takes over at once; shows it something
//   else, one turns into the other on the way. A box (`data-scene-box`) changes its own size and colour while its items go on.
// - What leaves is drawn into its edge and is gone quickly; what arrives grows into place, one after another.
import { clamp } from "../gestures/index.tsx";
import type { Copy } from "./measure.ts";
import { surfaceLayers, type Layer } from "./surface.ts";
import { plus, still, times, track, type Num, type Read, type Track } from "./tracks.ts";

/** Below this nobody sees it. */
const GONE = 0.03;
/** Size of something that is about to arrive, or has left. */
const SMALL = 0.55;
const LEFT = 0.72;
/** Frames before the first arrival, and between two of them: 40 and 34 ms. */
const FIRST = 2.4;
const NEXT = 2;
/** By then the picture on top has covered the one below. */
const COVERED = 12;

export interface SeenCopy {
  copy: Copy;
  opacity: Num;
  arrival: Num;
  /** Drawn size to laid out size. */
  ratio: Num;
}
/** An item as it is at this moment, relative to the box around it, with the speed it has. */
export interface SeenItem {
  x: Num;
  y: Num;
  w: Num;
  h: Num;
  r: Num;
  copies: SeenCopy[];
  isStretched: boolean;
  children: Seen;
}
export type Seen = Map<Copy["key"], SeenItem>;

/** An item on its way. */
export interface Going {
  key: Copy["key"];
  /** `[horizontal, vertical]`: the point that is tracked (0 start, 1 end), and the edge it rides with. */
  anchor: [number, number];
  hang: [number, number];
  x: Track;
  y: Track;
  /** The copy that will stay, or the last one. Sizes are relative to it. */
  main: Copy;
  scale?: Track;
  box?: Box;
  copies: { copy: Copy; opacity: Track; arrival: Track; share: number }[];
  children: Going[];
  /** Radius the main copy starts with, when scaling alone does not give it. */
  corner?: number;
}
export interface Box {
  w: Track;
  h: Track;
  r: Track;
  /** Where it ends. */
  width: number;
  height: number;
}

export const seenCopies = (copies: Copy[], ratio = 1): Seen =>
  new Map(
    copies.map((copy) => [
      copy.key,
      {
        x: still(copy.x * ratio),
        y: still(copy.y * ratio),
        w: still(copy.w * ratio),
        h: still(copy.h * ratio),
        r: still(copy.r * ratio),
        copies: [{ copy, opacity: still(1), arrival: still(1), ratio: still(ratio) }],
        isStretched: false,
        children: new Map(),
      },
    ]),
  );

const isBefore = (a: Node, b: Node): boolean => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

const mostVisible = (copies: SeenCopy[]): SeenCopy => copies.reduce((best, each) => (each.opacity[0] > best.opacity[0] ? each : best));

/** The point (start, middle, end) that has the shortest way. */
export const steadiest = (way: (anchor: number) => number): number =>
  [0.5, 0, 1].reduce((best, each) => (Math.abs(way(each)) < Math.abs(way(best)) - 0.5 ? each : best));

export const boxTracks = (w: Num, h: Num, r: Num, to: { w: number; h: number; r: number }): Box => ({
  w: track("width", w, to.w),
  h: track("height", h, to.h),
  r: track("radius", r, to.r),
  width: to.w,
  height: to.h,
});

/**
 * @param target what is in the box at the end; `undefined` when the box itself goes.
 * @param size the box around, as it is now.
 */
export function planItems(seen: Seen, target: Copy[], size: { w: Num; h: Num }, box: Box): Going[] {
  const going: Going[] = [];
  const { width, height } = box;
  /** How far the edges are from where they end. */
  const away = [plus(size.w, still(-width)), plus(size.h, still(-height))] as const;
  const hangOf = (copy: Copy): [number, number] => [
    width ? clamp((copy.x + copy.w / 2) / width, 0, 1) : 0.5,
    height ? clamp((copy.y + copy.h / 2) / height, 0, 1) : 0.5,
  ];
  const isSeen = (key: Copy["key"]): SeenItem | undefined => {
    const item = seen.get(key);
    return item && mostVisible(item.copies).opacity[0] >= GONE ? item : undefined;
  };

  let order = 0;
  for (const copy of [...target].sort((a, b) => a.x + a.y - b.x - b.y)) {
    const item = isSeen(copy.key);
    const hang = hangOf(copy);
    if (!item) {
      const delay = FIRST + NEXT * order++;
      going.push({
        key: copy.key,
        anchor: [0.5, 0.5],
        hang,
        x: track("x", still(copy.x + copy.w / 2), copy.x + copy.w / 2),
        y: track("y", still(copy.y + copy.h / 2), copy.y + copy.h / 2),
        main: copy,
        scale: track("scale", still(1), 1),
        copies: [{ copy, opacity: track("opacity", still(0), 1, delay), arrival: track("arrival", still(SMALL), 1, delay), share: 1 }],
        children: [],
      });
      continue;
    }
    going.push(travel(item, copy, copy, hang, false));
  }
  for (const [key, item] of seen) {
    if (target.some((copy) => copy.key === key) || !isSeen(key)) continue;
    const { copy } = mostVisible(item.copies);
    const w = Math.max(1, size.w[0]);
    const h = Math.max(1, size.h[0]);
    const hang: [number, number] = [clamp((item.x[0] + item.w[0] / 2) / w, 0, 1), clamp((item.y[0] + item.h[0] / 2) / h, 0, 1)];
    going.push(travel(item, copy, { ...copy, x: hang[0] * width - copy.w / 2, y: hang[1] * height - copy.h / 2 }, hang, true));
  }
  return going;

  /** `goal` is where `copy` ends; another place than its own when it leaves. */
  function travel(item: SeenItem, copy: Copy, goal: Copy, hang: [number, number], isLeaving: boolean): Going {
    const lead = mostVisible(item.copies);
    const own = item.copies.find((each) => each.copy.element === copy.element);
    const ride = [times(away[0], hang[0]), times(away[1], hang[1])] as const;
    const from = (axis: 0 | 1, anchor: number): Num => plus(plus(axis ? item.y : item.x, axis ? item.h : item.w, anchor), ride[axis], -1);
    const to = (axis: 0 | 1, anchor: number): number => (axis ? goal.y + anchor * goal.h : goal.x + anchor * goal.w);
    // The very same element with other words in it, or one line more, is as large as it was drawn: nothing in it is scaled. Its words
    // begin where they began.
    const isItself = lead.copy.element === copy.element && !item.isStretched;
    const pick = (axis: 0 | 1): number => (isLeaving ? 0.5 : steadiest((anchor) => from(axis, anchor)[0] - to(axis, anchor)));
    const anchor: [number, number] = isItself && !isLeaving ? [copy.isRtl ? 1 : 0, 0] : [pick(0), pick(1)];
    const isStretched =
      copy.isBox &&
      lead.copy.isBox &&
      (item.isStretched || Math.abs(item.w[0] / copy.w - item.h[0] / copy.h) > 0.02 || (!isLeaving && lead.copy.color !== copy.color));
    const isSame = isStretched || lead.copy.element === copy.element || lead.copy.signature === copy.signature;
    const isPicture = !isSame && copy.isPicture && lead.copy.isPicture;
    /** Things of one form are matched by width, everything else by height: a line of text keeps the size of its letters. */
    const isAlike = isSame && Math.abs((lead.copy.w * copy.h) / (lead.copy.h * copy.w) - 1) < 0.15;
    const ratio = isItself ? lead.ratio : isAlike ? times(item.w, 1 / copy.w) : times(item.h, 1 / copy.h);
    const next: Going = {
      key: copy.key,
      anchor,
      hang,
      x: track("x", from(0, anchor[0]), to(0, anchor[0])),
      y: track("y", from(1, anchor[1]), to(1, anchor[1])),
      main: copy,
      copies: [
        {
          copy,
          opacity: track(isLeaving ? "leaving" : "opacity", (isSame ? lead : own)?.opacity ?? still(0), isLeaving ? 0 : 1),
          arrival: track("arrival", (isSame ? lead : own)?.arrival ?? still(1), isLeaving ? LEFT : 1),
          share: 1,
        },
      ],
      children: [],
    };
    if (isStretched) {
      next.box = boxTracks(item.w, item.h, item.r, copy);
      const inside = item.isStretched ? item.children : seenCopies(lead.copy.children, lead.ratio[0]);
      next.children = planItems(inside, copy.children, item, next.box);
    } else {
      next.scale = track("scale", ratio, 1);
      const corner = item.r[0] / Math.max(0.01, ratio[0]);
      if ((isSame || isPicture) && Math.abs(corner - copy.r) > 1) next.corner = corner;
    }
    // One picture turns into another without the background shining through: only the upper one fades.
    const isUpper = isPicture && isBefore(lead.copy.element, copy.element);
    if (isPicture && !isUpper) next.copies[0]!.opacity = track("opacity", still(1), 1);
    for (const each of item.copies) {
      if (each.copy.element === copy.element) continue;
      // The others of a box stay: their items are still on their way out.
      if (isStretched) next.copies.push({ copy: each.copy, opacity: next.copies[0]!.opacity, arrival: next.copies[0]!.arrival, share: 1 });
      else if (!isSame || each !== lead)
        next.copies.push({
          copy: each.copy,
          opacity: isUpper && each === lead ? track("covered", each.opacity, 0, COVERED) : track("opacity", each.opacity, 0),
          arrival: track("arrival", each.arrival, isLeaving ? LEFT : 1),
          share: ratio[0] / each.ratio[0],
        });
    }
    return next;
  }
}

/** The box of an item at one moment, without the bounce of its arrival. */
const placeOf = (item: Going, box: Box, read: Read) => {
  const scale = item.scale ? read(item.scale) : 1;
  const w = item.box ? Math.max(0, read(item.box.w)) : item.main.w * scale;
  const h = item.box ? Math.max(0, read(item.box.h)) : item.main.h * scale;
  const x = read(item.x) + (read(box.w) - box.width) * item.hang[0];
  const y = read(item.y) + (read(box.h) - box.height) * item.hang[1];
  return { x, y, w, h, scale };
};

const NONE: Num = [0, 0];

/** What a change that is under way looks like now, to start the next one from. */
export function lookAt(items: Going[], box: Box, num: (item: Track) => Num): Seen {
  const away = [plus(num(box.w), still(-box.width)), plus(num(box.h), still(-box.height))] as const;
  return new Map(
    items.map((item) => {
      const scale = item.scale ? num(item.scale) : NONE;
      const w = item.box ? num(item.box.w) : times(scale, item.main.w);
      const h = item.box ? num(item.box.h) : times(scale, item.main.h);
      const seen: SeenItem = {
        x: plus(plus(num(item.x), away[0], item.hang[0]), w, -item.anchor[0]),
        y: plus(plus(num(item.y), away[1], item.hang[1]), h, -item.anchor[1]),
        w,
        h,
        r: item.box ? num(item.box.r) : times(scale, item.main.r),
        copies: item.copies.map(({ copy, opacity, arrival, share }) => ({
          copy,
          opacity: num(opacity),
          arrival: num(arrival),
          ratio: item.box ? [1, 0] : times(scale, 1 / share),
        })),
        isStretched: item.box !== undefined,
        children: item.box ? lookAt(item.children, item.box, num) : new Map(),
      };
      return [item.key, seen];
    }),
  );
}

/** One of the copies of a box draws it for all of them: the one that is painted first, so it covers no items of the others. */
export const surfaceOf = ({ copies }: Going): HTMLElement | null =>
  copies
    .map(({ copy }) => copy.element)
    .reduce((first, each) => (isBefore(each, first) ? each : first))
    .querySelector<HTMLElement>("[data-scene-surface]");

/** How the items are drawn. `box` is what they are in. */
export function itemLayers(items: Going[], box: Box): Layer[] {
  return items.flatMap((item): Layer[] => {
    const { anchor } = item;
    const layers = item.copies.map(({ copy, opacity, arrival, share }): Layer => ({
      element: copy.element,
      pose(read) {
        const place = placeOf(item, box, read);
        const grown = item.box ? 1 : read(arrival);
        const scale = item.box ? 1 : place.scale / share;
        const w = item.box ? place.w : copy.w * scale;
        const h = item.box ? place.h : copy.h * scale;
        const x = place.x - anchor[0] * w + (w * (1 - grown)) / 2 - copy.x;
        const y = place.y - anchor[1] * h + (h * (1 - grown)) / 2 - copy.y;
        return { transform: `translate(${x}px, ${y}px) scale(${scale * grown})`, opacity: clamp(read(opacity), 0, 1) };
      },
    }));
    if (!item.box) return layers;
    const own = item.box;
    const surface = surfaceOf(item);
    if (surface)
      layers.push(
        ...surfaceLayers(surface, Math.max(own.r.from, own.r.to), (read) => {
          const w = Math.max(0, read(own.w));
          const h = Math.max(0, read(own.h));
          return [w, h, clamp(read(own.r), 0, Math.min(w, h) / 2)];
        }),
      );
    return [...layers, ...itemLayers(item.children, own)];
  });
}
