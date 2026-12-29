import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: Sizes" };

// #region demo
export function Sizes() {
  return (
    <div class="flex flex-wrap items-end justify-center gap-8">
      <DoorLock id="large" label="Front door" />
      <DoorLock id="small" size="sm" label="Garage" />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Sizes />
    </div>
  );
}
