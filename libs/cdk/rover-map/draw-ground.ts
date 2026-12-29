import { css } from "../home-plan/colors.ts";
import type { HomeMapLook } from "../home-plan/map.ts";
import type { Box } from "../home-plan/plan.ts";
import { mixRgb, type Rgb } from "../light-tone/tone.ts";
import type { DrawnRobot } from "./robot.ts";

/** Width of what it cleans on one way, in units of the plan. */
export const ROVER_WIDTH = 15.4;
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];

/** Whether a robot works in the home. */
export const isAtHome = ({ state }: DrawnRobot): boolean => (state.place ?? "home") === "home";

/** How much of a robot is seen, 0 to 1. One in the garden comes with the garden: `share` is how much of that is shown. */
export const presenceOf = (robot: DrawnRobot, share: number): number =>
  isAtHome(robot) ? 1 : Math.min(1, Math.max(0, share * 1.4 - 0.3));

/** A chosen room gets a tint. A tint on grass does not read: a chosen lawn gets an outline. */
const drawPick = (pen: CanvasRenderingContext2D, look: HomeMapLook, box: Box, isHome: boolean): void => {
  const [a, b, c, d] = box;
  pen.beginPath();
  if (isHome) {
    pen.globalAlpha *= look.isDark ? 0.24 : 0.13;
    pen.fillStyle = css(look.accent);
    pen.rect(a, b, c - a, d - b);
    pen.fill();
    return;
  }
  pen.strokeStyle = css(look.accent);
  pen.lineWidth = 2 * look.one;
  pen.roundRect(a, b, c - a, d - b, 10);
  pen.stroke();
};

/** The parts of the track where it works, or those where it only drives, up to where it is now. */
const drawTrack = (pen: CanvasRenderingContext2D, robot: DrawnRobot, isWorking: boolean): void => {
  const { at, far, shown, way } = robot;
  pen.beginPath();
  for (let i = 1; i < way.length && far[i - 1]! < shown; i++) {
    if (!!way[i]![2] !== isWorking) continue;
    pen.moveTo(way[i - 1]![0], way[i - 1]![1]);
    if (far[i]! <= shown) pen.lineTo(way[i]![0], way[i]![1]);
    else pen.lineTo(...at);
  }
  pen.stroke();
};

/** The color of the track: cleaned floor, or mown grass. */
const trackColor = ({ accent, garden, home, isDark }: HomeMapLook, isHome: boolean): string =>
  css(
    isHome
      ? mixRgb(accent, home.floor, isDark ? 0.5 : 0.6)
      : mixRgb(garden.grass, garden.leaf, isDark ? 0.4 : 0.55),
  );

/** What lies on the ground for one robot: the rooms it was asked to do, its track and its dock. */
export function drawGround(
  pen: CanvasRenderingContext2D,
  look: HomeMapLook,
  robot: DrawnRobot,
  boxes: ReadonlyMap<string, Box>,
): void {
  const isHome = isAtHome(robot);
  const seen = presenceOf(robot, look.share);
  if (!seen) return;
  for (const [id, pick] of robot.picks) {
    const box = boxes.get(id);
    if (!box) continue;
    pen.globalAlpha = seen * pick;
    drawPick(pen, look, box, isHome);
  }
  pen.globalAlpha = seen;
  // Also without a track: what is drawn after this has always had these.
  pen.lineCap = pen.lineJoin = "round";
  pen.strokeStyle = trackColor(look, isHome);
  if (robot.state.track?.length) {
    // Wide where it works, a thin line where it only drives.
    pen.lineWidth = ROVER_WIDTH;
    drawTrack(pen, robot, true);
    pen.lineWidth = 2 * look.one;
    drawTrack(pen, robot, false);
  }
  const [x, y] = robot.state.dock;
  pen.fillStyle = css(mixRgb(look.home.card, look.isDark ? WHITE : BLACK, 0.45));
  pen.beginPath();
  pen.roundRect(x - 12, y + 9, 24, 5, 2.5);
  pen.fill();
  pen.globalAlpha = 1;
}
