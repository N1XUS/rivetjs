import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { roverArea, roverAt, roverPath, type RoverPath } from "@rivetjs/cdk/rover-map";
import type { RoverRobot } from "@rivetjs/ui/rover-map";

/** A second of the demo is about two minutes. In units of the plan. */
const SPEED = 320;
const MINUTE = 170;
const EVERY = 0.2;

/** Plays a robot: `report` hears about it five times a second. Yours comes from the robot. */
export function playRobot(plan: HomePlanShape, read: () => RoverRobot, report: (robot: RoverRobot) => void) {
  const { place = "home" } = read();
  let path: RoverPath | undefined;
  let driven = 0;
  let trouble = Infinity;
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => clearInterval(timer);
  const estimate = (order: readonly string[]) => (order.length ? roverPath(plan, { place, order, from: read().dock }).length / MINUTE : undefined);

  const drive = () => {
    const robot = read();
    driven += SPEED * EVERY;
    if (driven >= trouble) {
      trouble = Infinity;
      stop();
      return report({ ...robot, state: "caught", problem: "Caught on a cable" });
    }
    const { at, part, track } = roverAt(path!, driven);
    const isThere = driven >= path!.length;
    if (!isThere) return report({ ...robot, at, track, part, left: (path!.length - driven) / MINUTE });
    stop();
    const area = Math.round(roverArea(plan, place, robot.order) / 1100);
    // On its way back it was already done, or somebody called it.
    report({ ...robot, at, track, state: robot.state === "back" ? "idle" : "done", left: undefined, result: { area, minutes: path!.length / MINUTE } });
  };
  const go = () => {
    stop();
    timer = setInterval(drive, EVERY * 1000);
  };

  return {
    stop,
    estimate,
    start() {
      const robot = read();
      if (robot.state === "idle" || robot.state === "done") {
        path = roverPath(plan, { place, order: robot.order, from: robot.dock, to: robot.dock });
        driven = 0;
      }
      report({ ...robot, state: "run", part: robot.part ?? robot.order[0], problem: undefined });
      go();
    },
    pause() {
      stop();
      report({ ...read(), state: "pause" });
    },
    dock() {
      const robot = read();
      path = roverPath(plan, { place, order: [], from: robot.at ?? robot.dock, to: robot.dock });
      driven = 0;
      report({ ...robot, state: "back", order: [], track: undefined, problem: undefined });
      go();
    },
    /** A cable lies in its way. */
    trip() {
      trouble = driven + SPEED;
    },
  };
}
