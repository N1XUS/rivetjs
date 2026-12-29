import type { LightValue } from "@rivetjs/cdk/light-tone";
import { signal } from "@rivetjs/reactivity";
import { HomePlan } from "@rivetjs/ui/home-plan";
import { LightPad } from "@rivetjs/ui/light-pad";

import { HOME } from "../home.ts";

export const head = { title: "LightPad: On the plan" };

// #region demo
export function LivingRoom() {
  const lamps = {
    floor: {
      name: "Floor lamp",
      light: signal<LightValue>({ tone: { kind: "gradient", colors: ["hsb(338, 60%, 100%)", "hsb(10, 65%, 100%)", "hsb(36, 70%, 100%)"] }, brightness: 0.8 }),
    },
    ceiling: { name: "Ceiling", light: signal<LightValue>({ tone: { kind: "white", kelvin: 2700 }, brightness: 0.3 }) },
  };
  const chosen = signal<keyof typeof lamps>("floor");
  const lamp = () => lamps[chosen()];
  const states = () => ({
    floor: { value: lamps.floor.light() },
    ceiling: { value: lamps.ceiling.light() },
    livingBlind: { value: 0.2 },
  });
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <HomePlan
        plan={HOME}
        defaultRoom="living"
        daylight={0.4}
        states={states()}
        onDevicePress={(id) => {
          if (id === "floor" || id === "ceiling") chosen.set(id);
        }}
      />
      <LightPad id="pad" label={lamp().name} value={() => lamp().light()} onChange={(light) => lamp().light.set(light)} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LivingRoom />
    </div>
  );
}
