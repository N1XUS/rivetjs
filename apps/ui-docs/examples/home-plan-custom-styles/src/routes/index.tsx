import { HomePlan } from "@rivetjs/ui/home-plan";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <HomePlan
      class="max-w-sm border border-border [--home-plan-furniture:color-mix(in_oklab,var(--accent)_25%,var(--background))] [--home-plan-radius:10px]"
      plan={HOME}
      states={{ floor: { value: 0.6 }, pendant: { value: 0.8 } }}
    >
      <HomePlan.Rooms>
        {(room) => (
          <>
            <HomePlan.Room room={room()} class="focus-visible:bg-accent-soft" />
            <HomePlan.RoomTag room={room()} class="font-mono tracking-wider uppercase" />
          </>
        )}
      </HomePlan.Rooms>
      <HomePlan.BackButton class="rounded-lg" />
      <HomePlan.Controls class="gap-3">
        <HomePlan.TurnButton class="rounded-lg" />
        <HomePlan.ViewSwitch variant="ghost" />
      </HomePlan.Controls>
    </HomePlan>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
