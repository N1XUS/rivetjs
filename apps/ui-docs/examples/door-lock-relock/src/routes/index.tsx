import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: Locks Itself" };

// #region demo
export function LocksItself() {
  return <DoorLock id="door" label="Front door" defaultValue={false} relockAfter={10} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LocksItself />
    </div>
  );
}
