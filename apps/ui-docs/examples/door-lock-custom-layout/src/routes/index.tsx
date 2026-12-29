import { DoorLock } from "@rivetjs/ui/door-lock";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "DoorLock: Custom layout" };

// #region demo
export function Row() {
  return (
    <DoorLock
      id="door"
      class="w-full max-w-sm flex-row gap-4 rounded-3xl bg-surface p-4 text-start [--door-lock-size:88px]"
      label="Front door"
      defaultValue={false}
    >
      {(door) => (
        <>
          <DoorLock.Button />
          <div id="words" class="min-w-0 flex-1">
            <h3 class="text-sm text-muted">Front door</h3>
            <DoorLock.Status class="text-lg" />
            <DoorLock.Hint class="justify-start text-sm" />
          </div>
          <Button id="shut" size="sm" variant="secondary" isDisabled={door.isLocked()} onPress={() => door.lock()}>
            Lock
          </Button>
        </>
      )}
    </DoorLock>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Row />
    </div>
  );
}
