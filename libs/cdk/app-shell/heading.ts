/** A pointer has to go this many pixels before one can tell where it is heading. */
const LEAST = 5;
/** A pointer that would pass a target this close is meant for it as well. */
const NEAR = 8;

/** Watches where a pointer is heading, so that what lies on its way does not take over. */
export interface Heading {
  /** Notes where the pointer is now; call it for each of its events. */
  follow(event: PointerEvent): void;
  /** Tells whether the pointer would meet a box if it went on as it does. */
  isToward(box: DOMRect): boolean;
}

/** Tells from which share of a way on, and up to which one, a line runs between two edges. */
function between(from: number, step: number, low: number, high: number): readonly [number, number] {
  if (step === 0) return from >= low && from <= high ? [-Infinity, Infinity] : [Infinity, -Infinity];
  const [a, b] = [(low - from) / step, (high - from) / step];
  return a < b ? [a, b] : [b, a];
}

/** Creates the watch over one pointer. */
export function createHeading(): Heading {
  let x = 0;
  let y = 0;
  let stepX = 0;
  let stepY = 0;
  return {
    /** Takes a step in once it is long enough to tell a direction. */
    follow({ clientX, clientY }) {
      const [wayX, wayY] = [clientX - x, clientY - y];
      if (Math.hypot(wayX, wayY) < LEAST) return;
      [x, y, stepX, stepY] = [clientX, clientY, wayX, wayY];
    },
    /** Lets the last step go on in a straight line, and looks whether it meets the box. */
    isToward({ left, right, top, bottom }) {
      if (!stepX && !stepY) return false;
      const [inX, outX] = between(x, stepX, left - NEAR, right + NEAR);
      const [inY, outY] = between(y, stepY, top - NEAR, bottom + NEAR);
      return Math.max(inX, inY, 0) <= Math.min(outX, outY);
    },
  };
}
