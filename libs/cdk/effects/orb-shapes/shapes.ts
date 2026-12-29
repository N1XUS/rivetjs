// The shapes the orb knows by name: a drawing, its colours and how it moves once it is there.
import type { EffectPalettes } from "../palette.ts";
import type { OrbStroke, Point } from "./outline.ts";

/** Where the whole shape is: `x` / `y` in shares of the orb's size, `rotate` in radians, `scale` as a factor. */
export interface OrbPlace {
  x?: number;
  y?: number;
  rotate?: number;
  scale?: number;
}
/** `time` runs all the time, `since` starts when the shape was asked for; both in seconds. */
export type OrbMove = (time: number, since: number) => OrbPlace;

export interface OrbShapeDefinition {
  /** Lines in any units, or an SVG (a whole file, some elements, the `d` of a path). The largest closed line is the body. */
  strokes: readonly OrbStroke[] | string;
  /** Colours in order, for a dark and a light surface. Only used while the orb has no palette of its own. */
  palette?: EffectPalettes;
  /** Moves the whole shape. Sizes and turns blend when the shape changes. */
  move?: OrbMove;
}

export type OrbShapeName = "circle" | "smile" | "sad" | "heart" | "star" | "triangle" | "bolt" | "check";

const TAU = Math.PI * 2;
const around = (count: number, at: (angle: number) => Point): Point[] => Array.from({ length: count }, (_, i) => at((i / count) * TAU));
const closed = (points: readonly Point[]): OrbStroke => ({ points, isClosed: true });
const oval = (x: number, y: number, width: number, height: number): OrbStroke =>
  closed(around(40, (angle) => [x + Math.sin(angle) * width, y - Math.cos(angle) * height]));
/** `count` corners around the middle, the first one on top. */
const corners = (count: number, radius: (i: number) => number): Point[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * TAU - Math.PI / 2;
    return [Math.cos(angle) * radius(i), Math.sin(angle) * radius(i)];
  });
/** The same corners, rounded. */
const rounded = (points: readonly Point[], radius: number): Point[] =>
  points.flatMap((corner, i) => {
    const towards = (other: Point): Point => {
      const share = Math.min(radius / Math.hypot(other[0] - corner[0], other[1] - corner[1]), 0.5);
      return [corner[0] + (other[0] - corner[0]) * share, corner[1] + (other[1] - corner[1]) * share];
    };
    const from = towards(points.at(i - 1)!);
    const to = towards(points[(i + 1) % points.length]!);
    return Array.from({ length: 9 }, (_, j): Point => {
      const t = j / 8;
      const u = 1 - t;
      return [u * u * from[0] + 2 * u * t * corner[0] + t * t * to[0], u * u * from[1] + 2 * u * t * corner[1] + t * t * to[1]];
    });
  });

const CIRCLE = closed(around(200, (angle) => [Math.sin(angle), -Math.cos(angle)]));
/** `bend` 1 smiles, -1 does not. */
const face = (bend: number): OrbStroke[] => [
  CIRCLE,
  oval(-0.34, -0.21, 0.075, 0.13),
  oval(0.34, -0.21, 0.075, 0.13),
  {
    points: Array.from({ length: 12 }, (_, i): Point => {
      const x = i / 5.5 - 1;
      return [x * 0.44, 0.34 + bend * (1 - x * x) * 0.24 - bend * 0.12];
    }),
    isClosed: false,
  },
];
const heartbeat = (time: number): number => {
  const beat = time % 1.15;
  const push = (at: number, width: number) => Math.exp(-(((beat - at) / width) ** 2));
  return 1 + 0.075 * push(0.12, 0.07) + 0.045 * push(0.34, 0.08);
};

export const SHAPES: Record<OrbShapeName, OrbShapeDefinition> = {
  circle: { strokes: [CIRCLE] },
  smile: {
    strokes: face(1),
    palette: {
      dark: ["#ffd23c", "#ff9a3c", "#ff5f8a", "#ff9a3c", "#ffd23c", "#ffe98a"],
      light: ["#f59a00", "#f06a00", "#e8336a", "#f06a00", "#f59a00", "#f5b000"],
    },
    move: (time, since) => ({ y: -0.05 * Math.abs(Math.sin(since * 7)) * Math.exp(-since * 1.6), rotate: 0.05 * Math.sin(time * 1.5) }),
  },
  sad: {
    strokes: face(-1),
    palette: {
      dark: ["#5a8cff", "#3c6cf0", "#6a78ff", "#8c9cff", "#50b4ff", "#4a7cff"],
      light: ["#3c6cf0", "#2450d8", "#5a50e8", "#7078e8", "#1e8ce0", "#2c5ce8"],
    },
    move: (time) => ({ y: 0.05 + 0.008 * Math.sin(time * 1.1), rotate: 0.05 * Math.sin(time * 0.8), scale: 0.95 }),
  },
  heart: {
    strokes: [closed(around(240, (a) => [16 * Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]))],
    palette: {
      dark: ["#ff5078", "#ff3264", "#ff6e50", "#ff50a0", "#ff3264", "#ff8296"],
      light: ["#e8204c", "#d80a44", "#f04a28", "#e01e80", "#d80a44", "#f0406a"],
    },
    move: (time) => ({ scale: heartbeat(time) }),
  },
  star: {
    strokes: [
      closed(
        rounded(
          corners(10, (i) => (i % 2 ? 0.52 : 1)),
          0.12,
        ),
      ),
    ],
    palette: {
      dark: ["#ffe05a", "#ffb428", "#ff8c50", "#ffd24a", "#fff0a0", "#ffb428"],
      light: ["#f0a000", "#e88400", "#f06a28", "#f09a00", "#f5b400", "#e88400"],
    },
    // One point further, then it only sways.
    move: (time, since) => ({ rotate: (-TAU / 5) * Math.exp(-since * 3.2) + 0.09 * Math.sin(time * 1.7), scale: 1 + 0.02 * Math.sin(time * 3.1) }),
  },
  triangle: {
    strokes: [
      closed(
        rounded(
          corners(3, () => 1),
          0.42,
        ),
      ),
      oval(0, -0.11, 0.04, 0.2),
      oval(0, 0.26, 0.05, 0.042),
    ],
    palette: {
      dark: ["#ffb428", "#ff7828", "#ff5a32", "#ff9628", "#ffc850", "#ff7828"],
      light: ["#ec8c00", "#e85a00", "#dc3c14", "#e87400", "#f0a000", "#e85a00"],
    },
    move: (_, since) => ({ x: 0.05 * Math.sin(since * 38) * Math.exp(-since * 5), y: 0.03 }),
  },
  bolt: {
    strokes: [
      closed(
        rounded(
          [
            [0.15, -1],
            [-0.62, 0.16],
            [-0.04, 0.16],
            [-0.2, 1],
            [0.62, -0.22],
            [0.06, -0.22],
          ],
          0.1,
        ),
      ),
    ],
    palette: {
      dark: ["#50f0ff", "#3cb4ff", "#a078ff", "#50f0ff", "#c8faff", "#3cb4ff"],
      light: ["#00a8d8", "#0a78e8", "#7846e8", "#00a8d8", "#28c0e0", "#0a78e8"],
    },
    move: (_, since) => ({ scale: 1 + 0.1 * Math.exp(-since * 5) * Math.cos(since * 24) }),
  },
  check: {
    strokes: [
      {
        points: [
          [-0.9, 0.05],
          [-0.3, 0.65],
          [0.9, -0.6],
        ],
        isClosed: false,
      },
    ],
    palette: {
      dark: ["#3ce68c", "#28d2a0", "#78f0a0", "#3ce68c", "#b4ffc8", "#28d2a0"],
      light: ["#0c9a56", "#00a080", "#2cb060", "#0c9a56", "#30b070", "#00a080"],
    },
    move: (_, since) => ({ scale: 1 + 0.12 * Math.exp(-since * 5) * Math.cos(since * 20) }),
  },
};
