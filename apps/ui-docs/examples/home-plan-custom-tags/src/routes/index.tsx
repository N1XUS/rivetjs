import type { HomePlanStates } from "@rivetjs/cdk/home-plan";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { HomePlan, type HomePlanRoomState } from "@rivetjs/ui/home-plan";
import { Lightbulb } from "lucide";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Custom Tags" };

// #region demo
const EVENING: HomePlanStates = { ceiling: { value: 0.4 }, floor: { value: 0.7 }, pendant: { value: 0.8 }, hall: { value: 0.35 } };

export function Lamps() {
  const states = signal(EVENING);
  const on = (room: HomePlanRoomState) => room.devices().filter(({ id, kind }) => kind === "lamp" && states()[id]?.value).length;
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-3">
      <HomePlan plan={HOME} daylight={0.3} states={states()}>
        <HomePlan.Rooms>
          {(room) => (
            <>
              <HomePlan.Room room={room()} />
              <HomePlan.RoomTag room={room()} class="flex items-center gap-1.5">
                {(tag) => (
                  <>
                    {tag.defaultChildren()}
                    {on(tag) ? (
                      <span class="flex items-center gap-0.5 text-xs">
                        <Icon icon={Lightbulb} size={12} />
                        {on(tag)}
                      </span>
                    ) : null}
                  </>
                )}
              </HomePlan.RoomTag>
            </>
          )}
        </HomePlan.Rooms>
        <HomePlan.BackButton />
        <HomePlan.Controls />
      </HomePlan>
      <Button id="off" variant="secondary" onPress={() => states.set({})}>
        All lamps off
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Lamps />
    </div>
  );
}
