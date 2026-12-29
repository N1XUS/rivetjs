import type { HomeBrush } from "../painter/types.ts";
import type { Point } from "../plan.ts";
import type { LayerColors } from "./colors.ts";
import type { HomeLayerBrush, HomePoint } from "./types.ts";

/** What a layer is drawn with, besides the pen. The same object from picture to picture. */
export interface LayerState {
  /** Whether the floor of the plan is a dark one. */
  isDark: boolean;
  /** How high the next floor lies, in units. */
  storey: number;
  /** How much of the layer is there, 0 to 1. */
  share: number;
  /** Whether the pointer or the focus is on the thing. */
  isActive: boolean;
}

/** Creates what a layer draws with. `isFloor`: the pen itself is in units of the plan, for a drawing that lies. */
export function createLayerBrush(
  raw: HomeBrush,
  state: LayerState,
  colors: LayerColors,
  isFloor: boolean,
): HomeLayerBrush {
  /** Where the pen has to go for a point of the plan. */
  const put = ([x, y, z]: HomePoint): Point => (isFloor ? [x, y] : raw.at(x, y, z));

  /** Leads the pen through all points. */
  const trace = (points: readonly HomePoint[]): void => {
    raw.pen.beginPath();
    points.forEach((point, i) => (i ? raw.pen.lineTo(...put(point)) : raw.pen.moveTo(...put(point))));
  };

  /** Fills the shape between some points. */
  const face = (points: readonly HomePoint[], color: string): void => {
    trace(points);
    raw.pen.fillStyle = colors.read(color);
    raw.pen.fill();
  };

  const brush: HomeLayerBrush = {
    get pen() {
      return raw.pen;
    },
    get scale() {
      return raw.scale;
    },
    get up() {
      return raw.up;
    },
    get isDark() {
      return state.isDark;
    },
    get storey() {
      return state.storey;
    },
    get share() {
      return state.share;
    },
    get isActive() {
      return state.isActive;
    },
    at: (x, y, z) => raw.at(x, y, z),
    color: colors.read,
    face,
    line(points, { color, width = 2, dash, shift = 0, opacity = 1 }) {
      if (points.length < 2) return;
      const { pen } = raw;
      const strength = pen.globalAlpha;
      const unit = isFloor ? 1 : raw.scale;
      trace(points);
      pen.strokeStyle = colors.read(color);
      pen.lineWidth = width * unit;
      pen.lineCap = pen.lineJoin = "round";
      pen.globalAlpha = strength * opacity;
      if (dash) {
        pen.setLineDash(dash.map((part) => part * unit));
        pen.lineDashOffset = -shift * unit;
      }
      pen.stroke();
      if (dash) pen.setLineDash([]);
      pen.globalAlpha = strength;
    },
    box([a, b, c, d], { color, height, from = 0 }) {
      /** Fills a side with its color and with a shade over it. */
      const drawSide = ([x0, y0]: Point, [x1, y1]: Point, shade: string): void => {
        const corners = [
          [x0, y0, from],
          [x1, y1, from],
          [x1, y1, height],
          [x0, y0, height],
        ] as const;
        face(corners, color);
        face(corners, shade);
      };
      const [, zero] = raw.at(0, 0);
      const across = raw.at(1, 0)[1] - zero;
      const y = raw.at(0, 1)[1] > zero ? d : b;
      const x = across > 0 ? c : a;
      const hasX = Math.abs(across) > 0.001;
      if (raw.up > 0.01) {
        drawSide([a, y], [c, y], "rgba(0,0,0,.09)");
        if (hasX) drawSide([x, b], [x, d], "rgba(0,0,0,.18)");
      }
      const top = [
        [a, b, height],
        [c, b, height],
        [c, d, height],
        [a, d, height],
      ] as const;
      face(top, color);
      if (state.isActive) face(top, "rgba(255,255,255,.35)");
      return { y, x, hasX };
    },
  };
  return brush;
}
