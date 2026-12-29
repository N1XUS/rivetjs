import { signal, untrack } from "@rivetjs/reactivity";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

import { HOME } from "../home.ts";

export const head = { title: "RoverMap: Basic" };

// #region demo
export function Vacuum() {
  const robot = signal<RoverRobot>({ id: "vacuum", name: "Vacuum", state: "idle", dock: [30, 164], order: [] });
  const change = (to: Partial<RoverRobot>) => robot.set({ ...untrack(robot), ...to });
  return (
    <RoverMap
      id="rover"
      class="max-w-sm"
      aria-label="Vacuum"
      plan={HOME}
      robots={[robot()]}
      onOrderChange={(_, order) => change({ order, left: order.length * 6 || undefined })}
      onStart={() => change({ state: "run", part: untrack(robot).order[0] })}
      onPause={() => change({ state: "pause" })}
      onDock={() => change({ state: "idle", order: [], part: undefined, left: undefined })}
    />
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
