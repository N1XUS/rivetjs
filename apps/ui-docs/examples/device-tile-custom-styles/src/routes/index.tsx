import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { LampDesk } from "lucide";

export const head = { title: "DeviceTile: Custom styles" };

// #region demo
const LAMPS = ["Desk", "Shelf"];

export function Lamps() {
  const on = signal(["Desk"]);
  return (
    <DeviceTile.Group aria-label="Lamps" class="max-w-sm">
      {LAMPS.map((name) => (
        <DeviceTile
          class="[--device-tile-surface:#f4ecdf] [--device-tile-tint:#fcd34d] text-[#3b2f1c] *:rounded-md"
          name={name}
          icon={<Icon icon={LampDesk} />}
          value={on().includes(name)}
          onChange={(next) => on.set(next ? [...on(), name] : on().filter((other) => other !== name))}
        >
          {() => (
            <>
              <DeviceTile.Icon />
              <DeviceTile.Name class="font-serif text-lg" />
              <DeviceTile.Status class="text-[#6b5a3e]" />
              <DeviceTile.Switch class="text-[#3b2f1c]! before:rounded-md before:bg-white!" />
            </>
          )}
        </DeviceTile>
      ))}
    </DeviceTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Lamps />
    </div>
  );
}
