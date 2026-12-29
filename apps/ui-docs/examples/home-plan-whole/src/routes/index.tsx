import { HomePlan } from "@rivetjs/ui/home-plan";

import { HOUSE } from "../house.ts";

export const head = { title: "HomePlan: The Whole House" };

// #region demo
const ON = { ceiling: 0.55, floor: 0.7, pendant: 0.85, hall: 0.3, night: 0.5, landing: 0.35, easel: 0.8 };
const states = Object.fromEntries(Object.entries(ON).map(([id, value]) => [id, { value }]));

export function Family() {
  return <HomePlan id="house" class="w-full max-w-md" plan={HOUSE} defaultWhole states={states} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Family />
    </div>
  );
}
