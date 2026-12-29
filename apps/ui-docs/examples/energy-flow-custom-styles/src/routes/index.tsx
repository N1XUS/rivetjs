import { EnergyFlow } from "@rivetjs/ui/energy-flow";

import { DAY, NOW } from "../day.ts";

export const head = { title: "EnergyFlow: Custom styles" };

// #region demo
export function Energy() {
  return (
    <EnergyFlow
      id="energy"
      class="max-w-sm rounded-3xl bg-default p-5 [--energy-flow-battery:#0d9488] [--energy-flow-sun:#ea580c] [--energy-flow-surface:var(--default)]"
      moments={DAY}
      now={NOW}
      timeZone="Europe/Kyiv"
    >
      <EnergyFlow.Head class="mb-2">
        <EnergyFlow.Time class="text-3xl font-light" />
        <EnergyFlow.NowButton class="ms-auto h-9 rounded-lg bg-surface" />
        <EnergyFlow.Text class="basis-full" />
      </EnergyFlow.Head>
      <EnergyFlow.Picture>{(place) => <EnergyFlow.Place class="rounded-2xl bg-surface" place={place()} />}</EnergyFlow.Picture>
      <EnergyFlow.Day class="mt-6" />
      <EnergyFlow.Hours />
    </EnergyFlow>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Energy />
    </div>
  );
}
