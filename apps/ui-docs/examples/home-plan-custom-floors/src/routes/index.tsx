import { signal } from "@rivetjs/reactivity";
import { HomePlan } from "@rivetjs/ui/home-plan";

import { CABIN } from "../cabin.ts";

export const head = { title: "HomePlan: Custom Floor Buttons" };

// #region demo
const COLORS = { card: "#26352f", floor: "#b98f62", walls: "#6e5b49", furniture: "#8c6a4a", light: "#ffb45e" };
/** Windows that stand open, by floor. */
const OPEN: Record<string, number> = { up: 2 };

export function CabinAtDusk() {
  const levels = signal({ fire: 0.7, table: 0.8, loftBed: 0.6 });
  const states = () => Object.fromEntries(Object.entries(levels()).map(([id, value]) => [id, { value }]));
  return (
    <HomePlan
      class="cabin w-full max-w-md"
      plan={CABIN}
      colors={COLORS}
      daylight={0.15}
      states={states()}
      floorText={(floor) => (floor && OPEN[floor.id] ? `${OPEN[floor.id]} windows open` : "All windows closed")}
    >
      <HomePlan.Rooms />
      <HomePlan.Stairs />
      <HomePlan.Title />
      <HomePlan.BackButton />
      <HomePlan.FloorRail>
        <HomePlan.FloorPicker>
          {(floor) => (
            <HomePlan.FloorButton floor={floor()} isLit={!!OPEN[floor().id]}>
              {(state) => (
                <>
                  {state.defaultChildren()}
                  <span class="sr-only">{state.text()}</span>
                </>
              )}
            </HomePlan.FloorButton>
          )}
        </HomePlan.FloorPicker>
      </HomePlan.FloorRail>
    </HomePlan>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CabinAtDusk />
    </div>
  );
}
