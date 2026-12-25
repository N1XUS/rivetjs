import { createDevice } from "@rivetjs/cdk/device";
import { HomePlan } from "@rivetjs/ui/home-plan";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: Usage" };

// #region demo
const DEGREES: Record<string, string> = { living: "21.5°", kitchen: "22.0°", bedroom: "20.0°", bath: "22.5°" };
/** Your request goes here. These devices take half a second. */
const slow = () => new Promise<void>((resolve) => setTimeout(resolve, 500));

export function Home() {
  const devices = {
    ceiling: createDevice({ value: 0, send: slow }),
    floor: createDevice({ value: 0.6, send: slow }),
    livingBlind: createDevice({ value: 0.7, send: slow }),
    pendant: createDevice({ value: 0.8, send: slow }),
    kitchenBlind: createDevice({ value: 0.45, send: slow }),
    bed: createDevice({ value: 0, send: slow }),
    reading: createDevice({ value: 0, send: slow }),
    bedroomBlind: createDevice({ value: 0, send: slow }),
    hall: createDevice({ value: 0.35, send: slow }),
    bath: createDevice({ value: 0, send: slow }),
    door: createDevice({ value: 0, send: slow }),
  };
  const states = () => Object.fromEntries(Object.entries(devices).map(([id, device]) => [id, device.state()]));
  return (
    <HomePlan
      id="home"
      class="max-w-md"
      plan={HOME}
      states={states()}
      roomText={(room) => DEGREES[room.id]}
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
      <Home />
    </div>
  );
}
