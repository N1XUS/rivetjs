import { signal, untrack } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";
import { Droplets } from "lucide";

import { HOME } from "../home.ts";

export const head = { title: "RoverMap: Custom Room" };

// #region demo
/** From its sensor, or from the days since the last time. */
const DIRTY = new Set(["kitchen", "hall"]);

export function Vacuum() {
  const robot = signal<RoverRobot>({ id: "vacuum", name: "Vacuum", state: "idle", dock: [30, 164], order: [] });
  return (
    <RoverMap
      id="rover"
      class="max-w-sm"
      aria-label="Vacuum"
      plan={HOME}
      robots={[robot()]}
      onOrderChange={(_, order) => robot.set({ ...untrack(robot), order })}
    >
      <RoverMap.Map>
        <RoverMap.Rooms>
          {(part) => (
            <RoverMap.Room part={part()} aria-description={DIRTY.has(part().id) ? "Needs a wash" : undefined}>
              <RoverMap.RoomTag>
                {DIRTY.has(part().id) ? <Icon icon={Droplets} class="me-1 size-3.5" /> : null}
                {part().name}
                <RoverMap.RoomNumber />
              </RoverMap.RoomTag>
            </RoverMap.Room>
          )}
        </RoverMap.Rooms>
      </RoverMap.Map>
      <RoverMap.Line />
      <RoverMap.Actions />
    </RoverMap>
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
