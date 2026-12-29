import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: Controlled" };

// #region demo
export function Controlled() {
  const isLocked = signal(false);
  return (
    <div class="flex flex-col items-center gap-4">
      <DoorLock id="door" label="Front door" value={isLocked} />
      <p id="state" class="text-sm text-muted">
        The front door is {isLocked() ? "locked" : "unlocked"}.
      </p>
      <Button id="lock" size="sm" variant="secondary" onPress={() => isLocked.set(true)}>
        Lock it from here
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Controlled />
    </div>
  );
}
