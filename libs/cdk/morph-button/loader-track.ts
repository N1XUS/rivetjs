/** Lucide's `Check`, from its short side: that is how a hand draws it. */
const SHORT_END = [4, 12] as const;
const CORNER = [9, 17] as const;
const LONG_END = [20, 6] as const;
/** The circle, in the units of a 24 px icon. */
const CENTER = 12;
const RADIUS = 9.6;

/** Radius of the arc that touches the circle from inside and the short side of the check at its start. */
const arcRadius = (() => {
  const x = SHORT_END[0] - CENTER;
  return (RADIUS * RADIUS - x * x) / (2 * RADIUS + Math.SQRT2 * x);
})();
const arcCenter = [SHORT_END[0] + arcRadius * Math.SQRT1_2, SHORT_END[1] - arcRadius * Math.SQRT1_2] as const;
/** Angle of the point where the line leaves the circle. */
const leaving = Math.atan2(arcCenter[1] - CENTER, arcCenter[0] - CENTER) + 2 * Math.PI;

const arcLength = (leaving - (3 * Math.PI) / 4) * arcRadius;
const shortSide = Math.hypot(CORNER[0] - SHORT_END[0], CORNER[1] - SHORT_END[1]);
const longSide = Math.hypot(LONG_END[0] - CORNER[0], LONG_END[1] - CORNER[1]);

/** A point of the circle, as it stands in a path. */
const pointAt = (angle: number): string =>
  `${(CENTER + RADIUS * Math.cos(angle)).toFixed(4)} ${(CENTER + RADIUS * Math.sin(angle)).toFixed(4)}`;

const halfTurn = `A${RADIUS} ${RADIUS} 0 0 0 `;
const turn = `${halfTurn}${pointAt(leaving - Math.PI)}${halfTurn}${pointAt(leaving)}`;
const arc = `A${arcRadius.toFixed(4)} ${arcRadius.toFixed(4)} 0 0 0 ${SHORT_END[0]} ${SHORT_END[1]}`;
const check = `L${CORNER[0]} ${CORNER[1]}L${LONG_END[0]} ${LONG_END[1]}`;

/**
 * The way of the line: round the circle, off it along a small arc that touches both circle and check, down the short side and up the long
 * one. Places on it are counted from where it leaves the circle: before that they are negative, `start` to `end` is the check.
 */
export const LOADER_TRACK = {
  /** Two turns of the circle, the arc, the check. */
  path: `M${pointAt(leaving)}${turn}${turn}${arc}${check}`,
  /** Once round the circle. */
  round: 2 * Math.PI * RADIUS,
  /** The line is as long as the check. */
  line: shortSide + longSide,
  start: arcLength,
  corner: arcLength + shortSide,
  end: arcLength + shortSide + longSide,
} as const;

/** The check alone. */
export const LOADER_CHECK = `M${SHORT_END[0]} ${SHORT_END[1]}${check}`;

/** The track begins this far before the point where the line leaves the circle. */
export const LEAD = 2 * LOADER_TRACK.round;
/** Longer than the track: the line is there once. */
const GAP = Math.ceil(LEAD + LOADER_TRACK.end + LOADER_TRACK.line);

/** The line as a dash on the track, from its tail to its head. */
export const dashOf = (tail: number, head: number) => ({
  strokeDasharray: `${Math.max(0, head - tail)} ${GAP}`,
  strokeDashoffset: `${-(LEAD + tail)}`,
});

/** Attributes of the path for markup that waits: the line lies before the point where it leaves, and the sheet turns the picture. */
export const LOADER_REST = {
  d: LOADER_TRACK.path,
  "stroke-dasharray": `${LOADER_TRACK.line} ${GAP}`,
  "stroke-dashoffset": `${-(LEAD - LOADER_TRACK.line)}`,
} as const;
