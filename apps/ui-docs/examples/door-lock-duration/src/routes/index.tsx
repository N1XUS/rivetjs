import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: Hold Duration" };

// #region demo
export function Durations() {
  return (
    <div class="flex justify-center gap-4">
      <DoorLock id="gate" size="sm" label="Garden gate" duration={400} labels={{ hold: "Hold for a moment" }} />
      <DoorLock id="safe" size="sm" label="Safe" duration={2000} labels={{ hold: "Hold for 2 seconds" }} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Durations />
    </div>
  );
}
