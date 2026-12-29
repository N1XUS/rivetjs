import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

import { HOME } from "../home.ts";
import { playRobot } from "../robot.ts";

export const head = { title: "RoverMap: Vacuum and mower" };

// #region demo
const ROBOTS: readonly RoverRobot[] = [
  { id: "vacuum", name: "Vacuum", state: "idle", dock: [168, 218], order: [] },
  { id: "mower", name: "Mower", place: "garden", state: "idle", dock: [-34, 320], order: ["front"], left: 9 },
];

export function Robots() {
  const robots = signal(ROBOTS);
  const change = (next: RoverRobot) => robots.set(untrack(robots).map((one) => (one.id === next.id ? next : one)));
  const find = (id: string) => untrack(robots).find((one) => one.id === id)!;
  const play = Object.fromEntries(ROBOTS.map(({ id }) => [id, playRobot(HOME, () => find(id), change)]));
  onCleanup(() => Object.values(play).forEach((one) => one.stop()));
  return (
    <RoverMap
      id="rover"
      class="max-w-md"
      aria-label="Robots"
      plan={HOME}
      robots={robots()}
      onDock={(id) => play[id]!.dock()}
      onOrderChange={(id, order) => change({ ...find(id), state: "idle", order, track: undefined, at: undefined, left: play[id]!.estimate(order) })}
      onPause={(id) => play[id]!.pause()}
      onStart={(id) => play[id]!.start()}
    />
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
