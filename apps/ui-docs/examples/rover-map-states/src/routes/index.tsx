import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

import { HOME } from "../home.ts";

export const head = { title: "RoverMap: States" };

// #region demo
const VACUUM: RoverRobot = {
  id: "vacuum",
  name: "Vacuum",
  state: "run",
  dock: [30, 164],
  at: [250, 90],
  // Where it only drove, and where it cleaned.
  track: [
    [30, 164],
    [80, 150],
    [80, 60, false, "living"],
    [140, 60, true, "living"],
    [250, 60, true, "kitchen"],
    [250, 90, true, "kitchen"],
  ],
  order: ["living", "kitchen"],
  part: "kitchen",
  left: 5,
};
const STATES: Record<string, RoverRobot> = {
  run: VACUUM,
  pause: { ...VACUUM, state: "pause" },
  caught: { ...VACUUM, state: "caught", problem: "Caught on a cable" },
  done: { ...VACUUM, state: "done", at: undefined, result: { area: 24, minutes: 14 } },
};

export function States() {
  return (
    <div class="grid w-full max-w-3xl gap-x-6 gap-y-8 sm:grid-cols-2">
      {Object.entries(STATES).map(([name, robot]) => (
        <RoverMap id={name} aria-label={`Vacuum, ${name}`} plan={HOME} robots={[robot]} />
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}
