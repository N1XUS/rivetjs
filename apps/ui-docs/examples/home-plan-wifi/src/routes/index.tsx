import { HomePlan } from "@rivetjs/ui/home-plan";

import { HOUSE } from "../house.ts";
import { createWifi } from "../wifi.ts";

export const head = { title: "HomePlan: Wi-Fi strength" };

// #region demo
export function Signal() {
  const wifi = createWifi();
  return <HomePlan id="home" class="w-full max-w-md" plan={{ floors: [HOUSE.floors[0]!] }} layers={[wifi]} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Signal />
    </div>
  );
}
