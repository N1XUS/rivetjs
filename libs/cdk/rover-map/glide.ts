import { clamp, reducesMotion } from "../gestures/utils.ts";
import type { Point } from "../home-plan/plan.ts";
import type { DrawnRobot } from "./robot.ts";

/** Where the way is cut: at the length that is shown. */
const cutAt = ({ way, far, shown }: DrawnRobot): Point => {
  if (way.length < 2) return [way[0]![0], way[0]![1]];
  let i = 1;
  while (i < way.length - 1 && far[i]! < shown) i++;
  const [[a, b], [c, d]] = [way[i - 1]!, way[i]!];
  const long = far[i]! - far[i - 1]!;
  const share = long ? clamp((shown - far[i - 1]!) / long, 0, 1) : 1;
  return [a + (c - a) * share, b + (d - b) * share];
};

/** Drives a robot on and turns it into the way it drives. */
const drive = (robot: DrawnRobot, delta: number, end: number): void => {
  const [x, y] = robot.at;
  robot.shown = Math.min(end, robot.shown + robot.speed * delta);
  robot.at = cutAt(robot);
  const [dx, dy] = [robot.at[0] - x, robot.at[1] - y];
  if (Math.hypot(dx, dy) <= 0.01) return;
  const to = Math.atan2(dy, dx) - robot.turn;
  // The short way around.
  robot.turn += Math.atan2(Math.sin(to), Math.cos(to)) * (1 - Math.exp(-16 * delta));
};

/** Lets the color of the chosen rooms come and go. Tells whether one is still on its way. */
const fadePicks = ({ picks, state }: DrawnRobot, delta: number): boolean => {
  let isBusy = false;
  for (const id of state.order ?? []) if (!picks.has(id)) picks.set(id, 0);
  for (const [id, share] of picks) {
    const goal = Number(state.order?.includes(id) ?? false);
    const isThere = reducesMotion() || Math.abs(goal - share) < 0.01;
    const next = isThere ? goal : share + (goal - share) * (1 - Math.exp(-14 * delta));
    if (next !== goal) isBusy = true;
    if (!goal && next === goal) picks.delete(id);
    else picks.set(id, next);
  }
  return isBusy;
};

/** Moves a robot by one frame, `delta` in seconds. Tells whether anything of it still moves. */
export function glide(robot: DrawnRobot, delta: number): boolean {
  let isBusy = false;
  const end = robot.far.at(-1)!;
  if (reducesMotion()) robot.shown = end;
  if (robot.shown < end) {
    drive(robot, delta, end);
    isBusy = true;
  } else robot.at = cutAt(robot);
  if (robot.shake > 0) {
    robot.shake = Math.max(0, robot.shake - delta);
    isBusy = true;
  }
  return fadePicks(robot, delta) || isBusy;
}
