import { clamp, springValue } from "../gestures/index.tsx";
import { openingOf } from "./opening.ts";
import type { StoryParts } from "./parts.ts";

const OPEN = { stiffness: 260, damping: 28 };
export const CLOSE = { stiffness: 260, damping: 31 };
/** Where there is no face, the frame comes out of a circle of this size. */
const NO_FACE_RADIUS = 32;

/** A place or a distance, in pixels. */
interface Point {
  /** Pixels from the left, or to the right. */
  x: number;
  /** Pixels from the top, or downwards. */
  y: number;
}

/** The circle the frame is cut to at the face, by its middle in the frame. */
interface Circle extends Point {
  /** Half the width of the round face. */
  radius: number;
}

/** The size of the frame when nothing moves. */
interface Size {
  /** Pixels from edge to edge, sideways. */
  width: number;
  /** Pixels from the upper to the lower edge. */
  height: number;
  /** Radius of its own corners, from the stylesheet. */
  radius: number;
}

/** Both ends of the way: the round face and the frame at rest. */
interface Way {
  /** The face, moved to the nearest place inside the frame. */
  circle: Circle;
  /** How far the face really is outside of the frame. */
  beyond: Point;
  /** The frame at rest, as large as the stylesheet makes it. */
  frame: Size;
}

/** Moves the frame between face and full size, see `createFaceFlight`. */
export type FaceFlight = ReturnType<typeof createFaceFlight>;

/** The way of the frame out of a face and back into it, as one spring from 0 (face) to 1 (at rest). */
export function createFaceFlight(layer: HTMLElement, parts: StoryParts) {
  const { frame, mover, pages, veil } = parts;
  const opening = openingOf(frame);
  let way: Way = {
    circle: { x: 0, y: 0, radius: NO_FACE_RADIUS },
    beyond: { x: 0, y: 0 },
    frame: { width: 1, height: 1, radius: 0 },
  };

  /** Works out how far each side is cut when the way is `left` from its end. */
  const edgesAt = (left: number) => {
    const { circle, frame: size } = way;
    // The corners stay as round as the face; at the end they go out over those of the frame.
    const out = (circle.radius - size.radius) * 0.3 * clamp((0.2 - left) * 5, 0, 1);
    return {
      top: (circle.y - circle.radius) * left - out,
      right: (size.width - circle.x - circle.radius) * left - out,
      bottom: (size.height - circle.y - circle.radius) * left - out,
      left: (circle.x - circle.radius) * left - out,
    };
  };

  const share = springValue(0, {
    precision: 0.005,
    pose(now) {
      const left = 1 - now;
      const { circle, beyond, frame: size } = way;
      const toCircle = `translate(${(circle.x - size.width / 2) * left}px, ${(circle.y - size.height / 2) * left}px)`;
      // Never quite 1 on the way: Chromium leaves out what lies behind something opaque, and forgets that its corners are round.
      const opacity = left ? clamp(now * 6, 0, 0.999) : 1;
      const styles = [
        ...opening.pose(edgesAt(left)),
        [frame, { opacity }],
        [pages, { transform: `${toCircle} scale(${1 - 0.7 * clamp(left, 0, 1)})` }],
        [mover, { transform: `translate(${beyond.x * left}px, ${beyond.y * left}px)` }],
      ] as const;
      return veil ? [...styles, [veil, { opacity: clamp(now, 0, 1) }] as const] : styles;
    },
  });

  /** Begins to cut the frame, with corners as round as the face. */
  const startCutting = (): void => opening.start(way.frame.width, way.frame.height, way.circle.radius);

  return {
    /** Width of the frame, as measured before the last flight. */
    width: (): number => way.frame.width,
    /** Reads where face and frame are. Call it before anything is written for the flight. */
    measure(face: HTMLElement | null | undefined): void {
      way = measureWay(layer, frame, face);
    },
    /** Opens the frame out of the face. */
    open(): void {
      startCutting();
      share.set(0);
      share.to(1, { ...OPEN, onRest: opening.stop });
    },
    /** Turns around on the way back and opens again. */
    reopen(): void {
      share.to(1, { ...OPEN, onRest: opening.stop });
    },
    /** Takes the frame back into the face. */
    close(onRest: () => void): void {
      startCutting();
      share.to(0, { ...CLOSE, onRest });
    },
    /** Stays where it is and calls nobody. */
    destroy: (): void => share.stop(),
  };
}

/** Measures both ends of the way. Without a face the frame comes out of its own middle. */
function measureWay(layer: HTMLElement, frame: HTMLElement, face: HTMLElement | null | undefined): Way {
  const { offsetWidth: width, offsetHeight: height } = frame;
  const size: Size = {
    width,
    height,
    radius: Number.parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0,
  };
  if (!face?.isConnected) {
    return {
      circle: { x: width / 2, y: height / 2, radius: NO_FACE_RADIUS },
      beyond: { x: 0, y: 0 },
      frame: size,
    };
  }

  face.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  const round = face.querySelector<HTMLElement>("[data-story-face]") ?? face;
  const box = round.getBoundingClientRect();
  const layerBox = layer.getBoundingClientRect();
  const rest = restingPlace(frame, layer);
  const radius = Math.min(box.width, box.height) / 2;
  const x = box.left + box.width / 2 - layerBox.left - rest.x;
  const y = box.top + box.height / 2 - layerBox.top - rest.y;
  const circle = { x: clamp(x, radius, width - radius), y: clamp(y, radius, height - radius), radius };
  return { circle, beyond: { x: x - circle.x, y: y - circle.y }, frame: size };
}

/** Adds up where the frame rests in the layer. Its rectangle would have the way in it. */
function restingPlace(frame: HTMLElement, layer: HTMLElement): Point {
  const place = { x: 0, y: 0 };
  let each: HTMLElement | null = frame;
  while (each && each !== layer) {
    place.x += each.offsetLeft;
    place.y += each.offsetTop;
    each = each.offsetParent as HTMLElement | null;
  }
  return place;
}
