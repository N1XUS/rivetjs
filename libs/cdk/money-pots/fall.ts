import { clamp } from "../gestures/index.tsx";
import type { Box } from "./scene.ts";

/** Pulls the drop down, in pixels per second squared. */
const GRAVITY = 2600;
/** How long a drop floats up that was let go under water, in milliseconds. */
const FLOAT = 200;
/** A drop is carried this far below the upper edge of a glass, in pixels. */
const OVER_GLASS = 18;
/** Pictures per millisecond of the way. */
const PICTURES = 0.06;

/** A place in the root, in pixels from its corner. */
export interface Place {
  /** From the left edge of the root. */
  x: number;
  /** From the top edge of the root. */
  y: number;
}

/** The way of a drop into a glass, ready for the browser to play. */
export interface FallPath {
  /** How long it takes, in milliseconds. */
  duration: number;
  /** Where the drop is on its way. */
  way: Keyframe[];
  /** How the drop is squeezed on its way. */
  shape: Keyframe[];
}

/** The two halves of a way: first to the side, then down. */
interface Halves {
  /** Milliseconds of the way to the side, 0 when there is none. */
  side: number;
  /** Milliseconds of the fall, 0 when the drop floats up. */
  down: number;
  /** The height at which the fall begins. */
  top: number;
  /** Whether the drop floats up from under water. */
  isFloating: boolean;
}

/**
 * Plans the way of a drop. Let go over the water it falls from there, let go under it it floats up. From anywhere else it is carried over
 * the glass first, the longer the way the more time it takes, then it falls: what falls does not fly diagonally.
 */
export function planFall(from: Place, to: Place, box: Box): FallPath {
  const halves = planHalves(from, to, box);
  const duration = halves.side + halves.down;
  const count = Math.max(2, Math.ceil(duration * PICTURES));
  const path: FallPath = { duration, way: [], shape: [] };
  for (let i = 0; i <= count; i++) {
    const { x, y, falling } = placeAt((i / count) * duration, from, to, halves);
    path.way.push({ transform: `translate(${x}px, ${y}px)` });
    path.shape.push({ transform: `scale(${1 - 0.16 * falling}, ${1 + 0.2 * falling})` });
  }
  return path;
}

/** Decides how the drop gets over the water, and how long both halves take. */
function planHalves(from: Place, to: Place, box: Box): Halves {
  const isOverGlass = from.x >= box.left && from.x <= box.left + box.width;
  const isInside = isOverGlass && from.y <= box.top + box.height;
  if (isInside && from.y > to.y) return { side: FLOAT, down: 0, top: to.y, isFloating: true };
  const top = isInside ? from.y : Math.min(from.y, box.top + OVER_GLASS);
  const isCarried = !isInside && (Math.abs(to.x - from.x) > 8 || from.y > top);
  const distance = Math.hypot(to.x - from.x, top - from.y);
  return {
    side: isCarried ? clamp(170 + distance * 0.7, 190, 380) : 0,
    down: Math.sqrt((2 * Math.max(8, to.y - top)) / GRAVITY) * 1000,
    top,
    isFloating: false,
  };
}

/** Finds the drop at one moment of its way. `falling` is the part of the fall that is over, 0 to 1. */
function placeAt(ms: number, from: Place, to: Place, { side, down, top, isFloating }: Halves) {
  const share = side ? Math.min(1, ms / side) : 1;
  // Carried it starts softly, so one sees where it leaves from.
  const along = isFloating ? 1 - (1 - share) ** 2 : share * share * (3 - 2 * share);
  const falling = down ? clamp((ms - side) / down, 0, 1) : 0;
  const y = falling > 0 ? top + (to.y - top) * falling ** 2 : from.y + (top - from.y) * along;
  // Close to the glass it slides inwards while it falls.
  const x = from.x + (to.x - from.x) * (side ? along : falling);
  return { x, y, falling };
}
