import { EnergyFlow, type EnergyMoment } from "@rivetjs/ui/energy-flow";

import { DAY, NOW } from "../day.ts";

export const head = { title: "EnergyFlow: Off the grid" };

// #region demo
/** Kilowatt hours the battery holds. */
const SIZE = 12;
const describe = ({ battery = 0, store = 0 }: EnergyMoment) =>
  battery < 0 ? `The battery lasts for ${Math.round((store * SIZE) / -battery)} hours` : "The battery is filling";
/** Here nothing is sold: the battery takes all of it. */
const CABIN = DAY.map((moment) => ({ ...moment, battery: moment.sun! - moment.home }));

export function Cabin() {
  return <EnergyFlow id="energy" class="max-w-sm" describe={describe} isOffGrid moments={CABIN} now={NOW} timeZone="Europe/Kyiv" />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Cabin />
    </div>
  );
}
