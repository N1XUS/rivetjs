// The opening the frame comes through: a circle over the face that becomes the whole frame. An animated `clip-path` would do it in one
// line, but Safari redraws the picture for every step of that, on the main thread. Here four boxes lie one inside the other, each pushed in
// from one corner of the frame and cutting with that corner; what is in them is pushed back by the same way. Only transforms.
import type { Pose } from "../gestures/index.tsx";

/** Pixels cut off on each side. */
export interface Edges {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Opening {
  /** Cuts from now on, with round corners of `radius`. */
  start(width: number, height: number, radius: number): void;
  /** Nothing while it does not cut. */
  pose(edges: Edges): ReturnType<Pose>;
  /** The boxes take part in nothing. */
  stop(): void;
}

/** Top left, top right, bottom right, bottom left: which sides a box is pushed in from. */
const CORNERS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const;

/** Puts what is in `frame` into the boxes. They stay there and have no box of their own at rest. */
export function openingOf(frame: HTMLElement): Opening {
  const boxes = Array.from({ length: 5 }, () => frame.ownerDocument.createElement("div"));
  boxes.reduce((outer, box) => (outer.append(box), box));
  boxes[4]!.append(...frame.childNodes);
  frame.append(boxes[0]!);
  let isCutting = false;
  const stop = (): void => {
    isCutting = false;
    for (const box of boxes) box.style.cssText = "display:contents";
  };
  stop();

  return {
    start(width, height, radius) {
      isCutting = true;
      let [atX, atY] = [0, 0];
      boxes.forEach((box, i) => {
        // As big as the frame and a corner more, away from its own corner: pushed out at the end, it still covers the other side.
        const [x, y] = CORNERS[i] ? [CORNERS[i]![0] < 0 ? -radius : 0, CORNERS[i]![1] < 0 ? -radius : 0] : [0, 0];
        const more = CORNERS[i] ? radius : 0;
        box.style.cssText = `position:absolute;left:${x - atX}px;top:${y - atY}px;width:${width + more}px;height:${height + more}px`;
        // `clip`, not `hidden`: nothing that gets the focus can scroll it.
        if (CORNERS[i]) box.style.cssText += `;overflow:clip;border-radius:${radius}px`;
        [atX, atY] = [x, y];
      });
    },
    pose({ top, right, bottom, left }) {
      if (!isCutting) return [];
      let [atX, atY] = [0, 0];
      return boxes.map((box, i) => {
        const corner = CORNERS[i];
        const [x, y] = corner ? [corner[0] > 0 ? left : -right, corner[1] > 0 ? top : -bottom] : [0, 0];
        const transform = `translate(${(x - atX).toFixed(2)}px, ${(y - atY).toFixed(2)}px)`;
        [atX, atY] = [x, y];
        return [box, { transform }] as const;
      });
    },
    stop,
  };
}
