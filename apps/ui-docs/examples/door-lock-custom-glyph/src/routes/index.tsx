import { DoorLock } from "@rivetjs/ui/door-lock";
import { Icon } from "@rivetjs/kit/icon";
import { DoorOpen, Warehouse } from "lucide";

export const head = { title: "DoorLock: Custom sign" };

// #region demo
export function Garage() {
  return (
    <DoorLock
      id="garage"
      label="Garage"
      labels={{ locked: "Closed", unlocked: "Open", hold: "Hold to open", confirm: "Press again to open", tap: "Tap to close" }}
    >
      <DoorLock.Button>
        <DoorLock.Glyph>{(door) => <Icon icon={door.face() === "unlocked" ? DoorOpen : Warehouse} />}</DoorLock.Glyph>
      </DoorLock.Button>
      <DoorLock.Text />
    </DoorLock>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Garage />
    </div>
  );
}
