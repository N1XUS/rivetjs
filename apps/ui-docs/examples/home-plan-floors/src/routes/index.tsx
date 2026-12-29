import { createDevice } from "@rivetjs/cdk/device";
import { HomePlan } from "@rivetjs/ui/home-plan";

import { CABIN } from "../cabin.ts";

export const head = { title: "HomePlan: Several Floors" };

// #region demo
/** Your request goes here. These devices take half a second. */
const slow = () => new Promise<void>((resolve) => setTimeout(resolve, 500));

export function Cabin() {
  const devices = {
    fire: createDevice({ value: 0.7, send: slow }),
    table: createDevice({ value: 0.8, send: slow }),
    wash: createDevice({ value: 0, send: slow }),
    porch: createDevice({ value: 0.3, send: slow }),
    cabinBlind: createDevice({ value: 1, send: slow }),
    cabinDoor: createDevice({ value: 0, send: slow }),
    loft: createDevice({ value: 0, send: slow }),
    loftBed: createDevice({ value: 0.6, send: slow }),
    loftBlind: createDevice({ value: 0.4, send: slow }),
  };
  const states = () => Object.fromEntries(Object.entries(devices).map(([id, device]) => [id, device.state()]));
  return (
    <HomePlan
      id="cabin"
      class="w-full max-w-md"
      plan={CABIN}
      states={states()}
      onDevicePress={(id) => {
        const device = devices[id as keyof typeof devices];
        void device.ask(device.wanted() > 0 ? 0 : 0.8);
      }}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Cabin />
    </div>
  );
}
