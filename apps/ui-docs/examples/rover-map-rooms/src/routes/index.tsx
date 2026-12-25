import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

import { HOME } from "../home.ts";
import { playRobot } from "../robot.ts";

export const head = { title: "RoverMap: Rooms in order" };

// #region demo
export function Vacuum() {
  const robot = signal<RoverRobot>({ id: "vacuum", name: "Vacuum", state: "idle", dock: [168, 218], order: ["living", "hall"], left: 14 });
  const play = playRobot(
    HOME,
    () => untrack(robot),
    (next) => robot.set(next),
  );
  onCleanup(() => play.stop());
  return (
    <div class="flex w-full max-w-md flex-col gap-3">
      <RoverMap
        id="rover"
        aria-label="Vacuum"
        plan={HOME}
        robots={[robot()]}
        onDock={() => play.dock()}
        onOrderChange={(_, order) => {
          robot.set({ ...untrack(robot), state: "idle", order, track: undefined, at: undefined, left: play.estimate(order) });
        }}
        onPause={() => play.pause()}
        onStart={() => play.start()}
      />
      <Button id="cable" class="self-start" isDisabled={robot().state !== "run"} size="sm" variant="secondary" onPress={() => play.trip()}>
        Leave a cable
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Vacuum />
    </div>
  );
}
