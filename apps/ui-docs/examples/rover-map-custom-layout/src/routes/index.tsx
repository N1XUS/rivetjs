import { signal, untrack } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";
import { Cat, Fan } from "lucide";

import { HOME } from "../home.ts";

export const head = { title: "RoverMap: Custom Layout" };

// #region demo
const BATTERY: Record<string, number> = { vacuum: 82, mop: 41 };

export function Robots() {
  const robots = signal<readonly RoverRobot[]>([
    { id: "vacuum", name: "Vacuum", state: "idle", dock: [30, 164], order: [] },
    { id: "mop", name: "Mop", state: "idle", dock: [60, 164], order: ["kitchen"] },
  ]);
  const isStrong = signal(false);
  const change = (id: string, to: Partial<RoverRobot>) => robots.set(untrack(robots).map((one) => (one.id === id ? { ...one, ...to } : one)));
  return (
    <RoverMap
      id="rover"
      class="max-w-sm"
      aria-label="Robots"
      defaultRobot="mop"
      plan={HOME}
      robots={robots()}
      onOrderChange={(id, order) => change(id, { order })}
      onStart={(id) => change(id, { state: "run" })}
      onPause={(id) => change(id, { state: "pause" })}
    >
      {(map) => (
        <>
          <RoverMap.Map>
            <RoverMap.Rooms />
            <RoverMap.Marker at={[258, 20]} aria-label="The cat" class="text-warning" role="img">
              <Icon icon={Cat} class="size-6" />
            </RoverMap.Marker>
          </RoverMap.Map>
          <RoverMap.Robots>
            {(robot) => (
              <RoverMap.Robot robot={robot()}>
                {robot().name} <span class="text-muted tabular-nums">{BATTERY[robot().id]}%</span>
              </RoverMap.Robot>
            )}
          </RoverMap.Robots>
          <RoverMap.Line />
          <RoverMap.Actions>
            <RoverMap.StartButton />
            <Button id="mode" class="min-h-12" variant="secondary" onPress={() => isStrong.set(!isStrong())}>
              <Icon icon={Fan} />
              {isStrong() ? "Strong" : "Quiet"}
            </Button>
            <Button id="all" class="min-h-12" variant="secondary" onPress={() => change(map.robot()!.id, { order: HOME.rooms.map(({ id }) => id) })}>
              All rooms
            </Button>
          </RoverMap.Actions>
        </>
      )}
    </RoverMap>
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
