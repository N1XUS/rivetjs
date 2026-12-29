import type { HomeMapLook } from "../home-plan/map.ts";
import type { HomePlanShape } from "../home-plan/plan.ts";
import { drawGround } from "./draw-ground.ts";
import { drawRobot } from "./draw-robot.ts";
import { glide } from "./glide.ts";
import { firstDrawn, hearReport, type DrawnRobot, type RoverState } from "./robot.ts";

/** Robots for `attachHomeMap`, which calls all three on every frame. */
export interface RoverScene {
  /** Moves everything by `delta` seconds. `true` while something moves. */
  step(delta: number): boolean;
  /** Draws what lies on the ground: chosen rooms, tracks and docks. */
  under(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  /** Draws the robots, over the walls and the names. */
  over(context: CanvasRenderingContext2D, look: HomeMapLook): void;
}

/** Robots on the map of a home and its garden. A robot glides from one report to the next, and nothing moves when none comes. */
export function createRoverScene(plan: HomePlanShape, read: () => readonly RoverState[]): RoverScene {
  const parts = [...plan.rooms, ...(plan.garden?.zones ?? [])];
  const boxes = new Map(parts.map(({ id, box }) => [id, box]));
  const robots = new Map<string, DrawnRobot>();

  /** Reads the reports: robots come, go and drive on. */
  const hear = (): void => {
    const states = read();
    const now = performance.now();
    for (const id of robots.keys()) if (!states.some((state) => state.id === id)) robots.delete(id);
    for (const state of states) {
      const robot = robots.get(state.id);
      if (robot) hearReport(robot, state, now);
      else robots.set(state.id, firstDrawn(state));
    }
  };

  return {
    step(delta) {
      hear();
      let isBusy = false;
      for (const robot of robots.values()) isBusy = glide(robot, delta) || isBusy;
      return isBusy;
    },
    under(pen, look) {
      for (const robot of robots.values()) drawGround(pen, look, robot, boxes);
    },
    over(pen, look) {
      for (const robot of robots.values()) drawRobot(pen, look, robot);
      pen.globalAlpha = 1;
    },
  } satisfies RoverScene;
}
