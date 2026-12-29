// Where the lifted content is. All numbers are relative to the place of the tile: `HOME` is that place.
import { clamp, resist } from "../gestures/index.tsx";

export interface TilePose {
  /** Pixels the top left corner has moved. */
  x: number;
  y: number;
  scale: number;
  /** Radians. */
  turn: number;
}
export interface Spot {
  x: number;
  y: number;
}
/** One or two fingers, or a mouse. */
export type Pinch = readonly Spot[];

export const HOME: TilePose = { x: 0, y: 0, scale: 1, turn: 0 };
/** Two fingers turn it by this share of what they turn. */
const TURN = 0.6;

const middle = (fingers: Pinch): Spot => {
  const [a, b = a] = fingers as [Spot, Spot?];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
};
const spread = (fingers: Pinch): number => (fingers.length > 1 ? Math.hypot(fingers[1]!.x - fingers[0]!.x, fingers[1]!.y - fingers[0]!.y) : 1);
const angle = (fingers: Pinch): number => (fingers.length > 1 ? Math.atan2(fingers[1]!.y - fingers[0]!.y, fingers[1]!.x - fingers[0]!.x) : 0);

/** Past the ends it gives way less and less. */
export const softly = (scale: number, most: number): number =>
  scale < 1 ? 1 - resist(1 - scale, 0.3) : scale > most ? most + resist(scale - most, 0.8) : scale;

/** `pose` after the fingers went from `from` to `to`: what was between them is still between them. */
export function pinchPose(pose: TilePose, from: Pinch, to: Pinch, most: number): TilePose {
  const scale = softly(pose.scale * (spread(to) / Math.max(1, spread(from))), most);
  const turned = angle(to) - angle(from);
  const turn = pose.turn + Math.atan2(Math.sin(turned), Math.cos(turned)) * TURN;
  return around(pose, middle(from), middle(to), scale, turn);
}

/** `pose` scaled by `by` around a point, as a wheel does it. */
export const zoomPose = (pose: TilePose, at: Spot, by: number, most: number): TilePose => around(pose, at, at, clamp(pose.scale * by, 0.9, most), pose.turn);

/** The point of the content that was at `from` is at `to`. */
function around(pose: TilePose, from: Spot, to: Spot, scale: number, turn: number): TilePose {
  const grown = scale / pose.scale;
  const cos = Math.cos(turn - pose.turn) * grown;
  const sin = Math.sin(turn - pose.turn) * grown;
  const x = from.x - pose.x;
  const y = from.y - pose.y;
  return { x: to.x - (x * cos - y * sin), y: to.y - (x * sin + y * cos), scale, turn };
}

/** As big as the window allows, in the middle of it. `tile` is its place in the window. */
export function bigPose(tile: { left: number; top: number; width: number; height: number }, window: { width: number; height: number }, most: number): TilePose {
  const scale = Math.min((window.width * 0.92) / tile.width, (window.height * 0.8) / tile.height, most);
  return { scale, turn: 0, x: (window.width - tile.width * scale) / 2 - tile.left, y: (window.height - tile.height * scale) / 2 - tile.top };
}

export const mixPose = (from: TilePose, to: TilePose, share: number): TilePose => ({
  x: from.x + (to.x - from.x) * share,
  y: from.y + (to.y - from.y) * share,
  scale: from.scale + (to.scale - from.scale) * share,
  turn: from.turn + (to.turn - from.turn) * share,
});
