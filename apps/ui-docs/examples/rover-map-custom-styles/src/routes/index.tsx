import { signal, untrack } from "@rivetjs/reactivity";
import { RoverMap, type RoverRobot } from "@rivetjs/ui/rover-map";

import { HOME } from "../home.ts";

export const head = { title: "RoverMap: Custom Styles" };

// #region demo
export function Vacuum() {
  const robot = signal<RoverRobot>({ id: "vacuum", name: "Vacuum", state: "idle", dock: [30, 164], order: ["kitchen"] });
  return (
    <RoverMap
      id="rover"
      class="max-w-sm gap-4 rounded-2xl bg-default p-4"
      aria-label="Vacuum"
      colors={{ accent: "#b4532a", floor: "#f6ecdf", walls: "#d8c3a8", furniture: "#e6d5bf" }}
      plan={HOME}
      robots={[robot()]}
      onOrderChange={(_, order) => robot.set({ ...untrack(robot), order })}
    >
      <RoverMap.Line class="min-h-0 text-lg font-semibold" />
      <RoverMap.Map>
        <RoverMap.Rooms>
          {(part) => (
            <RoverMap.Room part={part()}>
              <RoverMap.RoomTag class="rounded-md bg-transparent text-[#5b2a14] in-aria-pressed:bg-[#b4532a] in-aria-pressed:text-white" />
            </RoverMap.Room>
          )}
        </RoverMap.Rooms>
      </RoverMap.Map>
      <RoverMap.Actions class="flex-row-reverse">
        <RoverMap.StartButton class="rounded-lg bg-[#b4532a] text-white" />
        <RoverMap.DockButton class="rounded-lg bg-background" />
      </RoverMap.Actions>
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
