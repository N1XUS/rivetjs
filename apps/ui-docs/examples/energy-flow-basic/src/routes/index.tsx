import { EnergyFlow } from "@rivetjs/ui/energy-flow";

import { DAY, NOW } from "../day.ts";

export const head = { title: "EnergyFlow: Basic" };

// #region demo
export function Energy() {
  return <EnergyFlow id="energy" class="max-w-sm" moments={DAY} now={NOW} timeZone="Europe/Kyiv" />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Energy />
    </div>
  );
}
