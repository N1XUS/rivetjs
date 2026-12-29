import { css } from "../home-plan/colors.ts";
import type { HomeMapLook } from "../home-plan/map.ts";
import { mixRgb, type Rgb } from "../light-tone/tone.ts";
import { presenceOf } from "./draw-ground.ts";
import { SHAKE, type DrawnRobot } from "./robot.ts";

/** Radius of its body, in units of the plan. */
export const ROVER_SIZE = 11;
/** On a small map it stays large enough to be found: this radius in pixels. */
const LEAST = 7.5;
const BLACK: Rgb = [0, 0, 0];

/** A round plate that lies flat, some way above the floor. */
interface Disc {
  /** How high above the floor, in units of the plan. */
  height: number;
  /** Its radius, in units of the plan. */
  radius: number;
  /** Its color, as CSS writes it. */
  color: string;
  /** How far beside the middle of the robot it is, in units of the plan. */
  offset?: readonly [x: number, y: number];
}

/** The robot itself: a shadow, a body of plates on each other, and an eye that shows where it looks. */
export function drawRobot(pen: CanvasRenderingContext2D, look: HomeMapLook, robot: DrawnRobot): void {
  const { accent, isDark, lost, onFloor, scale, share } = look;
  const { at, shake, state, turn } = robot;
  const seen = presenceOf(robot, share);
  if (!seen) return;
  pen.globalAlpha = seen;
  const size = Math.max(ROVER_SIZE, LEAST / scale);
  const [x, y] = [at[0] + Math.sin((shake / SHAKE) * Math.PI * 4) * 3, at[1]];
  /** Draws one plate at its height. */
  const draw = ({ color, height, offset: [dx, dy] = [0, 0], radius }: Disc): void =>
    onFloor(
      pen,
      () => {
        pen.fillStyle = color;
        pen.beginPath();
        pen.arc(x + dx, y + dy, radius, 0, 7);
        pen.fill();
      },
      height,
    );
  const body = state.isCaught ? lost : accent;
  const top = size * 0.36;
  draw({ height: 0, radius: size * 1.12, color: `rgb(0 0 0 / ${isDark ? 0.3 : 0.15})`, offset: [3, 3] });
  const rim = css(mixRgb(body, BLACK, 0.32));
  for (let height = 1; height < top; height += 0.8 / scale) draw({ height, radius: size, color: rim });
  draw({ height: top, radius: size, color: css(body) });
  const eye = [Math.cos(turn) * size * 0.6, Math.sin(turn) * size * 0.6] as const;
  draw({ height: top, radius: size * 0.17, color: "#fff", offset: eye });
}
