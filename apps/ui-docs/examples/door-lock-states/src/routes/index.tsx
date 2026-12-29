import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: States" };

// #region demo
export function States() {
  return (
    <div class="grid grid-cols-2 gap-x-4 gap-y-10">
      <DoorLock id="locked" size="sm" label="Front door" value={true} />
      <DoorLock id="unlocking" size="sm" label="Back door" value={true} asked={false} />
      <DoorLock id="unlocked" size="sm" label="Garage" value={false} />
      <DoorLock id="lost" size="sm" label="Cellar" value={false} isUnanswered />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}
