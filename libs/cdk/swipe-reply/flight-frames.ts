/** How long the icon hops on the message, in milliseconds. */
export const LANDING = 680;
export const UP = "cubic-bezier(0.2, 0.7, 0.4, 1)";
const FALL = "cubic-bezier(0.5, 0, 0.9, 0.5)";
const STEPS = 24;

/** Squash, hop, squash less, small hop, settle: ms, y, scale x, scale y, tilt, the way to the next one. Rising slows, falling speeds up. */
const HOPS: readonly [number, number, number, number, number, string][] = [
  [0, 0, 1.2, 1.2, 0, UP],
  [55, 5, 1.5, 0.58, 0, UP],
  [125, -9, 0.84, 1.24, -14, UP],
  [215, -19, 1, 1, -6, FALL],
  [310, 0, 0.92, 1.12, 6, UP],
  [355, 4, 1.3, 0.74, 0, UP],
  [435, -7, 0.96, 1.06, 7, FALL],
  [515, 0, 1, 1, 0, UP],
  [550, 1.5, 1.12, 0.9, 0, UP],
  [LANDING, 0, 1, 1, 0, UP],
];

/** What the message does under the icon: ms, y, scale. */
const GIVE: readonly [number, number, number][] = [
  [0, 0, 1],
  [60, 7, 0.95],
  [190, -2, 1.012],
  [310, 0, 1],
  [360, 3, 0.98],
  [470, -1, 1.004],
  [LANDING, 0, 1],
];

/** The way of an icon from the bar to the message. */
export interface FlightPath {
  /** Pixels to the start, sideways from the end. */
  dx: number;
  /** Pixels to the start, down from the end. */
  dy: number;
  /** Size at the start, as a share of the size at the end. */
  size: number;
  /** How long it flies, in milliseconds. Further takes longer. */
  duration: number;
  /** How far the arc rises above a straight line, in pixels. */
  lift: number;
  /** The way it tilts: `-1` when it comes from the left. */
  side: 1 | -1;
}

/** Works out the way between two places of an icon. */
export function planFlight(from: DOMRect, to: DOMRect): FlightPath {
  const dx = from.x + from.width / 2 - to.x - to.width / 2;
  const dy = from.y + from.height / 2 - to.y - to.height / 2;
  const distance = Math.hypot(dx, dy);
  return {
    dx,
    dy,
    size: from.width / Math.max(1, to.width),
    duration: 240 + distance * 0.5,
    lift: 26 + distance * 0.12,
    side: dx < 0 ? -1 : 1,
  };
}

/** The arc of the icon through the air, tilted at its highest point. */
export const arcFrames = ({ dx, dy, lift, side }: FlightPath): Keyframe[] =>
  Array.from({ length: STEPS + 1 }, (_, i) => {
    const time = i / STEPS;
    const along = 1 - (1 - time) ** 1.7;
    const down = time * time * (1.6 - 0.6 * time);
    const arc = Math.sin(Math.PI * time);
    return {
      translate: `${dx * (1 - along)}px ${dy * (1 - down) - lift * arc}px`,
      rotate: `${side * 24 * arc}deg`,
    };
  });

/** The hops after the landing. An icon this small needs real ones: a spring on its scale cannot be seen. */
export const hopFrames = (side: number, strength: number): Keyframe[] =>
  HOPS.map(([ms, y, scaleX, scaleY, tilt, easing]) => ({
    offset: ms / LANDING,
    easing,
    translate: `0 ${y}px`,
    scale: `${1 + (scaleX - 1) * strength} ${1 + (scaleY - 1) * strength}`,
    rotate: `${tilt * side}deg`,
  }));

/** The message as it gives under the icon, twice. */
export const giveFrames = (): Keyframe[] =>
  GIVE.map(([ms, y, scale]) => ({
    offset: ms / LANDING,
    easing: UP,
    translate: `0 ${y}px`,
    scale: `${scale}`,
  }));
