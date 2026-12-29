import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

import { HOME } from "../home.ts";

export const head = { title: "RoverMap: Controlled" };

// #region demo
const ROBOTS: RoverRobot[] = [
  { id: "vacuum", name: "Vacuum", state: "done", dock: [30, 164], order: ["living"], result: { minutes: 9 } },
  { id: "mop", name: "Mop", state: "caught", dock: [60, 164], at: [225, 90], order: ["kitchen"], part: "kitchen", problem: "Out of water" },
];

export function Robots() {
  const shown = signal("vacuum");
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <div class="flex items-center gap-2">
        <span id="shown" class="grow text-sm text-muted">
          Looks at {ROBOTS.find(({ id }) => id === shown())?.name}
        </span>
        {ROBOTS.map(({ id, name }) => (
          <Button id={id} size="sm" variant="secondary" onPress={() => shown.set(id)}>
            {name}
          </Button>
        ))}
      </div>
      <RoverMap aria-label="Robots" plan={HOME} robot={shown()} robots={ROBOTS} onRobotChange={(robot) => shown.set(robot)} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Robots />
    </div>
  );
}
