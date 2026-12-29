import { reducesMotion, tick } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { RoverAction, RoverMapState } from "./context.ts";
import type { Fleet } from "./fleet.ts";
import type { OwnProps } from "./root-props.ts";

/** What can be asked of the robot that is looked at, and what became of it. */
type Orders = Pick<RoverMapState, "look" | "choose" | "start" | "pause" | "dock" | "asked" | "isUnanswered">;

/** A shake of the head: it does not take rooms while it drives. */
const shake = (element: Element | null | undefined): void => {
  if (!element || reducesMotion()) return;
  element.animate(
    [0, -4, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 300 },
  );
};

/** Turns presses into callbacks of the app, and waits for their answers. */
export function createOrders(props: OwnProps, fleet: Fleet, root: () => HTMLElement | undefined): Orders {
  const answer = createAnswer<RoverAction>();
  const { canPick, isFree, robot } = fleet;

  /** Shakes the name of a room, or whatever the app has drawn on it. */
  const refuse = (id: string): void => {
    const room = root()?.querySelector(`[data-home-map-part="${CSS.escape(id)}"]`);
    shake(room?.querySelector("[data-rover-tag]") ?? room?.firstElementChild);
  };

  return {
    asked: answer.asked,
    isUnanswered: answer.isUnanswered,
    look(id) {
      answer.clear();
      fleet.keep(id);
      props.onRobotChange?.(id);
    },
    choose(id) {
      untrack(() => {
        const now = robot();
        if (!now || !canPick(id)) return;
        if (!isFree()) return refuse(id);
        tick(8);
        answer.clear();
        // After it is done the next choice begins from nothing.
        const before = now.state === "done" ? [] : now.order;
        const isChosen = before.includes(id);
        props.onOrderChange?.(now.id, isChosen ? before.filter((one) => one !== id) : [...before, id]);
      });
    },
    start() {
      const now = untrack(robot);
      if (!now || now.state === "run" || now.state === "back") return;
      if (untrack(isFree) && !now.order.length) return;
      tick(10);
      answer.wait("start", props.onStart?.(now.id));
    },
    pause() {
      const now = untrack(robot);
      if (now?.state !== "run") return;
      tick(10);
      answer.wait("pause", props.onPause?.(now.id));
    },
    dock() {
      const now = untrack(robot);
      if (!now || now.state === "back" || untrack(isFree)) return;
      tick(8);
      answer.wait("dock", props.onDock?.(now.id));
    },
  } satisfies Orders;
}
