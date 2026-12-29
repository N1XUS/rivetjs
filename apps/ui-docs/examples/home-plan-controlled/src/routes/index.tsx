import { signal } from "@rivetjs/reactivity";
import { HomePlan, type HomePlanView } from "@rivetjs/ui/home-plan";
import { Switch } from "@rivetjs/ui/switch";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Controlled" };

// #region demo
export function Controlled() {
  const room = signal<string | null>(null);
  const view = signal<HomePlanView>("3d");
  const where = () => HOME.rooms.find(({ id }) => id === room())?.name ?? "Whole home";
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <HomePlan
        id="home"
        hasControls={false}
        plan={HOME}
        room={room()}
        onRoomChange={(id) => room.set(id)}
        view={view()}
        onViewChange={(next) => view.set(next)}
      />
      <div class="flex items-center justify-between">
        <span id="where">
          {where()}, {view() === "3d" ? "standing" : "flat"}
        </span>
        <Switch isSelected={view() === "3d"} onChange={(is3d) => view.set(is3d ? "3d" : "flat")}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            3D
          </Switch.Content>
        </Switch>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
