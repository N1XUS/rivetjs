import { createDevice } from "@rivetjs/cdk/device";
import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: Usage" };

// #region demo
export function FrontDoor() {
  const door = createDevice({
    value: true,
    /** Your request goes here. This lock takes almost a second. */
    send: () => new Promise<void>((resolve) => setTimeout(resolve, 900)),
  });
  return (
    <DoorLock
      id="door"
      label="Front door"
      value={door.value}
      asked={door.asked}
      isUnanswered={door.isUnanswered}
      onChange={(isLocked) => void door.ask(isLocked)}
      onRetry={() => void door.retry()}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <FrontDoor />
    </div>
  );
}
