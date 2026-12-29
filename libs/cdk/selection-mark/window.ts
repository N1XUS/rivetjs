// A box that moves and changes its size with transforms alone. Two layers with hidden overflow, both as long as the room they are in: the
// outer one ends where the box ends, the inner one starts where the box starts, so round corners stay round and the browser can play the
// whole flight off the main thread. What stands still inside the box (a second copy of the words) is pushed back by the way of the box.
//
// A frame around the box is drawn twice, by the start and by the end of it: each layer cuts off what the other one draws.
import type { Pose } from "../gestures/index.tsx";

export type Axis = "x" | "y";

export interface Spot {
  /** Along the axis, and how far the room reaches. */
  start: number;
  size: number;
  /** Across it. */
  top: number;
  height: number;
}

export interface Look {
  background: string;
  /** In px, or the browser would measure them against the room. */
  radius: string;
  /** All round. `opacity`: of the frame, whose colour is solid, because its two halves lie on each other. */
  frame?: { border: string; opacity: string } | undefined;
}

export interface MovingWindow {
  readonly element: HTMLElement;
  /** Stands still under the window. Filled by the caller. */
  readonly sheet: HTMLElement;
  /** Puts the room somewhere in its offset parent. */
  lay(room: Spot): void;
  /** `from` and `to` are places in the offset parent. */
  pose(from: number, to: number): ReturnType<Pose>;
}

const FILL = "position:absolute;inset:0;margin:0;box-sizing:border-box;";

export function movingWindow(document: Document, axis: Axis, look: Look): MovingWindow {
  const make = (style: string): HTMLElement => {
    const element = document.createElement("div");
    element.style.cssText = style;
    return element;
  };
  const element = make("position:absolute;margin:0;overflow:hidden;pointer-events:none;contain:layout style");
  const front = make(`${FILL}overflow:hidden`);
  const back = make(`${FILL}overflow:hidden`);
  const sheet = make(FILL);
  front.style.borderRadius = back.style.borderRadius = look.radius;
  back.style.background = look.background;
  element.setAttribute("aria-hidden", "true");
  element.inert = true;
  back.append(sheet);
  let ahead: HTMLElement | undefined;
  if (look.frame) {
    const both = make(`${FILL}opacity:${look.frame.opacity}`);
    const edge = `${FILL}border-radius:${look.radius};border:${look.frame.border}`;
    ahead = make(edge);
    both.append(make(edge), ahead);
    back.prepend(both);
  }
  front.append(back);
  element.append(front);
  let room: Spot = { start: 0, size: 0, top: 0, height: 0 };
  const move = (way: number) => ({ transform: axis === "x" ? `translateX(${way}px)` : `translateY(${way}px)` });
  return {
    element,
    sheet,
    lay(next) {
      room = next;
      const [left, top, width, height] = axis === "x" ? [next.start, next.top, next.size, next.height] : [next.top, next.start, next.height, next.size];
      Object.assign(element.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
    },
    pose(from, to) {
      const start = from - room.start;
      const end = to - room.start;
      return [
        [front, move(end - room.size)],
        [back, move(room.size - end + start)],
        [sheet, move(-start)],
        ...(ahead ? [[ahead, move(end - start - room.size)] as const] : []),
      ];
    },
  };
}
