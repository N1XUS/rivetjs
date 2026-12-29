import type { Copy } from "./measure.ts";
import { plus, still, times } from "./tracks.ts";
import type { Num, Track } from "./tracks.ts";
import type { Box, Going, Seen, SeenCopy, SeenItem } from "./types.ts";

/** Below this nobody sees it. */
const GONE = 0.03;
/** Stands in for the scale of a box, which has none. */
const NONE: Num = [0, 0];

/** The items of a scene at rest. `ratio` is their drawn size to the measured one. */
export const seenCopies = (copies: Copy[], ratio = 1): Seen =>
  new Map(
    copies.map((copy): [Copy["key"], SeenItem] => [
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

/** The copy that shows most, it stands for the item. */
export const mostVisible = (copies: SeenCopy[]): SeenCopy =>
  copies.reduce((best, each) => (each.opacity[0] > best.opacity[0] ? each : best));

/** Tells whether enough of an item shows to start from it. */
export const isVisible = (item: SeenItem): boolean => mostVisible(item.copies).opacity[0] >= GONE;

/** The copies of an item in the middle of a change. */
const copiesNow = (item: Going, scale: Num, num: (item: Track) => Num): SeenCopy[] =>
  item.copies.map(({ copy, opacity, arrival, share }) => ({
    copy,
    opacity: num(opacity),
    arrival: num(arrival),
    ratio: item.box ? [1, 0] : times(scale, 1 / share),
  }));

/** What a change that is under way looks like now, to start the next one from. `num` reads a track with its speed. */
export function lookAt(items: Going[], box: Box, num: (item: Track) => Num): Seen {
  const wider = plus(num(box.w), still(-box.width));
  const higher = plus(num(box.h), still(-box.height));
  /** One item with its place, size and copies. */
  const seenItem = (item: Going): SeenItem => {
    const scale = item.scale ? num(item.scale) : NONE;
    const w = item.box ? num(item.box.w) : times(scale, item.main.w);
    const h = item.box ? num(item.box.h) : times(scale, item.main.h);
    return {
      x: plus(plus(num(item.x), wider, item.hang[0]), w, -item.anchor[0]),
      y: plus(plus(num(item.y), higher, item.hang[1]), h, -item.anchor[1]),
      w,
      h,
      r: item.box ? num(item.box.r) : times(scale, item.main.r),
      copies: copiesNow(item, scale, num),
      isStretched: item.box !== undefined,
      children: item.box ? lookAt(item.children, item.box, num) : new Map(),
    };
  };
  return new Map(items.map((item) => [item.key, seenItem(item)]));
}
