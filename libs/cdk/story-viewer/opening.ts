import type { Pose } from "../gestures/index.tsx";

/** How far the opening is pushed in from each side of the frame, in pixels. */
export interface Edges {
  /** Pixels cut off at the upper edge. */
  top: number;
  /** Pixels cut off at the right edge. */
  right: number;
  /** Pixels cut off at the lower edge. */
  bottom: number;
  /** Pixels cut off at the left edge. */
  left: number;
}

/** How far one box is moved, in pixels. */
interface Shift {
  /** Pixels to the right, negative to the left. */
  x: number;
  /** Pixels down, negative for upwards. */
  y: number;
}

/** The hole in front of the frame that grows from a circle to the whole frame. */
export interface Opening {
  /** Cuts from now on, with round corners of `radius`. */
  start(width: number, height: number, radius: number): void;
  /** Gives the styles of the boxes for these edges, or none while it does not cut. */
  pose(edges: Edges): ReturnType<Pose>;
  /** Takes the boxes out of the layout until the next start. */
  stop(): void;
}

/** Top left, top right, bottom right, bottom left: which sides a box is pushed in from. */
const CORNERS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const;

/**
 * Cuts the frame with transforms only: Safari would draw an animated `clip-path` again for every step. Four boxes lie one inside the
 * other, each pushed in from one corner and cutting with that corner. The fifth pushes the content back by the same way. The content of
 * `frame` moves into them and stays there.
 */
export function openingOf(frame: HTMLElement): Opening {
  const boxes = nestBoxes(frame);
  let isCutting = false;

  /** Leaves the boxes in the page, but without a box of their own. */
  const stop = (): void => {
    isCutting = false;
    for (const box of boxes) box.style.cssText = "display:contents";
  };
  stop();

  const opening: Opening = {
    start(width, height, radius) {
      isCutting = true;
      let outer: Shift = { x: 0, y: 0 };
      boxes.forEach((box, i) => {
        const corner = CORNERS[i];
        // As big as the frame and a corner more, away from its own corner: pushed out at the end, it still covers the other side.
        const own: Shift = { x: corner?.[0] === -1 ? -radius : 0, y: corner?.[1] === -1 ? -radius : 0 };
        const more = corner ? radius : 0;
        const place = `position:absolute;left:${own.x - outer.x}px;top:${own.y - outer.y}px`;
        const size = `width:${width + more}px;height:${height + more}px`;
        // `clip`, not `hidden`: nothing that gets the focus can scroll it.
        const cut = corner ? `;overflow:clip;border-radius:${radius}px` : "";
        box.style.cssText = `${place};${size}${cut}`;
        outer = own;
      });
    },
    pose(edges) {
      if (!isCutting) return [];
      let outer: Shift = { x: 0, y: 0 };
      return boxes.map((box, i) => {
        const own = shiftOf(CORNERS[i], edges);
        const transform = `translate(${(own.x - outer.x).toFixed(2)}px, ${(own.y - outer.y).toFixed(2)}px)`;
        outer = own;
        return [box, { transform }] as const;
      });
    },
    stop,
  };
  return opening;
}

/** Puts five boxes into the frame, one inside the other, and its content into the last one. */
function nestBoxes(frame: HTMLElement): HTMLElement[] {
  const boxes = Array.from({ length: 5 }, () => frame.ownerDocument.createElement("div"));
  boxes.reduce((outer, box) => (outer.append(box), box));
  boxes[4]!.append(...frame.childNodes);
  frame.append(boxes[0]!);
  return boxes;
}

/** Tells how far a box is pushed in from its corner; the one without a corner stays. */
function shiftOf(corner: (typeof CORNERS)[number] | undefined, edges: Edges): Shift {
  if (!corner) return { x: 0, y: 0 };
  return {
    x: corner[0] > 0 ? edges.left : -edges.right,
    y: corner[1] > 0 ? edges.top : -edges.bottom,
  };
}
