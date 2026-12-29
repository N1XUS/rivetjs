import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { Coffee, Snowflake } from "lucide";

export const head = { title: "DeviceTile: Controlled" };

// #region demo
export function Kitchen() {
  const open = signal<string | null>(null);
  const isFreezerOn = signal(true);
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <span id="open">{open() ? `${open()} is open` : "All tiles are closed"}</span>
        <Button id="show" size="sm" variant="secondary" onPress={() => open.set("Freezer")}>
          Why so much power?
        </Button>
      </div>
      <DeviceTile.Group aria-label="Kitchen">
        <DeviceTile
          name="Kettle"
          icon={<Icon icon={Coffee} />}
          value={false}
          detail="0.2 kWh today"
          isOpen={open() === "Kettle"}
          onOpenChange={(next) => open.set(next ? "Kettle" : null)}
        >
          <DeviceTile.History aria-label="Power today" values={[0, 0, 1, 0, 0, 0.6, 0, 0]} labels={["0", "12", "Now"]} />
        </DeviceTile>
        <DeviceTile
          id="freezer"
          name="Freezer"
          icon={<Icon icon={Snowflake} />}
          value={isFreezerOn()}
          status={isFreezerOn() ? "120 W" : "Off"}
          detail="1.9 kWh today, the door stood open at 9"
          isOpen={open() === "Freezer"}
          onChange={(next) => isFreezerOn.set(next)}
          onOpenChange={(next) => open.set(next ? "Freezer" : null)}
        >
          <DeviceTile.History aria-label="Power today" values={[0.3, 0.3, 0.3, 1, 0.9, 0.5, 0.3, 0.3]} labels={["0", "12", "Now"]} />
        </DeviceTile>
      </DeviceTile.Group>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Kitchen />
    </div>
  );
}
