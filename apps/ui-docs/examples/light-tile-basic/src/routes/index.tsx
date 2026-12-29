import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { LightTile } from "@rivetjs/ui/light-tile";
import { LampCeiling, LampDesk, LampFloor } from "lucide";

export const head = { title: "LightTile: Usage" };

// #region demo
export function LivingRoom() {
  const ceiling = signal(0.4);
  const floor = signal(0.75);
  const desk = signal(0);
  const blind = signal(0.6);
  return (
    <div class="grid w-full max-w-sm grid-cols-2 gap-2">
      <LightTile id="ceiling" label="Ceiling" icon={<Icon icon={LampCeiling} />} value={ceiling} />
      <LightTile
        id="floor"
        label="Floor lamp"
        icon={<Icon icon={LampFloor} />}
        tone={{ kind: "gradient", colors: ["hsb(338, 60%, 100%)", "hsb(10, 65%, 100%)", "hsb(36, 70%, 100%)"] }}
        value={floor}
      />
      <LightTile id="desk" label="Reading lamp" icon={<Icon icon={LampDesk} />} tone={{ kind: "white", kelvin: 5000 }} value={desk} />
      <LightTile id="blind" kind="blind" label="Blind" value={blind} />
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
