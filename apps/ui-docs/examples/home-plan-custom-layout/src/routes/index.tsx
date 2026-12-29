import { signal } from "@rivetjs/reactivity";
import { HomePlan, useHomePlan } from "@rivetjs/ui/home-plan";
import { Label } from "@rivetjs/ui/label";
import { Slider } from "@rivetjs/ui/slider";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Custom Layout" };

// #region demo
/** The first lamp of every room, 0 to 100. */
const LAMP: Record<string, string> = { living: "ceiling", kitchen: "pendant", bedroom: "bed", hall: "hall", bath: "bath" };

function RoomLight(props: { levels: Record<string, number>; onChange: (lamp: string, level: number) => void }) {
  const home = useHomePlan();
  const lamp = () => LAMP[home.room()?.id ?? ""]!;
  return (
    <Slider
      id="light"
      class="mt-auto w-full rounded-2xl bg-overlay p-3 shadow-overlay"
      value={props.levels[lamp()]!}
      onChange={(level) => props.onChange(lamp(), level as number)}
    >
      <Label>{home.room()?.name}</Label>
      <Slider.Output />
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  );
}

export function LightOnThePlan() {
  const levels = signal<Record<string, number>>({ ceiling: 40, pendant: 80, bed: 0, hall: 35, bath: 0 });
  const states = () => Object.fromEntries(Object.entries(levels()).map(([id, level]) => [id, { value: level / 100 }]));
  return (
    <HomePlan class="max-w-sm" plan={HOME} daylight={0.2} states={states()}>
      {(home) => (
        <>
          <HomePlan.Rooms />
          <HomePlan.BackButton />
          <HomePlan.Controls>
            <HomePlan.TurnButton by={-45} />
          </HomePlan.Controls>
          {home.room() ? (
            <HomePlan.Overlay class="flex p-3">
              <RoomLight levels={levels()} onChange={(lamp, level) => levels.update((all) => ({ ...all, [lamp]: level }))} />
            </HomePlan.Overlay>
          ) : null}
        </>
      )}
    </HomePlan>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LightOnThePlan />
    </div>
  );
}
