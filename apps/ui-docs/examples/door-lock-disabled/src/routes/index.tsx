import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: Disabled" };

// #region demo
export function Guest() {
  return (
    <div class="flex justify-center gap-4">
      <DoorLock id="front" isDisabled size="sm" label="Front door" labels={{ disabled: "No key for this door" }} />
      <DoorLock id="garage" isDisabled size="sm" label="Garage" defaultValue={false} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Guest />
    </div>
  );
}
