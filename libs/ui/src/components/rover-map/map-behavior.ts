import { attachHomeMap } from "@rivetjs/cdk/home-plan";
import type { HomeMapController } from "@rivetjs/cdk/home-plan";
import { createRoverScene } from "@rivetjs/cdk/rover-map";
import type { RoverState } from "@rivetjs/cdk/rover-map";
import { untrack } from "@rivetjs/reactivity";

import type { RoverMapContextValue } from "./context.ts";
import type { RoverRobot } from "./root-props.ts";

/** The cdk on the map, attached once it is seen. */
interface MapBehavior {
  /** Shows new reports of the robots. The first time, it takes over from the picture of the server. */
  show: (element: HTMLElement, robots: readonly RoverRobot[]) => void;
  /** Lets go of the map, if it was ever attached. */
  destroy: () => void;
}

/** Joins the canvas with the robots of the app. */
export function createMapBehavior({ map: rover, place, plan }: RoverMapContextValue): MapBehavior {
  let map: HomeMapController | undefined;
  let shown = untrack(rover.robots);
  /** Same object for the same report: the scene goes by that. */
  const reports = new WeakMap<RoverRobot, RoverState>();
  /** A robot of the app as the scene knows it. */
  const reportOf = (robot: RoverRobot): RoverState => {
    const report = reports.get(robot) ?? { ...robot, isCaught: robot.state === "caught" };
    reports.set(robot, report);
    return report;
  };
  /** Puts the behaviour on an element. */
  const attachTo = (element: HTMLElement): HomeMapController => {
    const scene = createRoverScene(plan(), () => shown.map(reportOf));
    return attachHomeMap(element, {
      plan: plan(),
      get place() {
        return untrack(place);
      },
      step: scene.step,
      under: scene.under,
      over: scene.over,
      // The ground is a larger button of its room: what is off or not there is off here too.
      onPress: (id) =>
        element.querySelector<HTMLElement>(`[data-home-map-part="${CSS.escape(id)}"]`)?.click(),
    });
  };

  return {
    show(element, robots) {
      untrack(() => {
        map ??= attachTo(element);
        shown = robots;
        map.update();
      });
    },
    destroy: () => map?.destroy(),
  } satisfies MapBehavior;
}
