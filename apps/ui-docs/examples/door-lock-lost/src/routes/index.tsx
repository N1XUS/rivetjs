import { createDevice } from "@rivetjs/cdk/device";
import { DoorLock } from "@rivetjs/ui/door-lock";

export const head = { title: "DoorLock: No answer" };

// #region demo
export function Garage() {
  let tries = 0;
  const door = createDevice({
    value: false,
    async send() {
      await new Promise((resolve) => setTimeout(resolve, 900));
      if (++tries === 1) throw new Error("Out of reach");
    },
  });
  return (
    <DoorLock
      id="door"
      label="Garage"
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
      <Garage />
    </div>
  );
}
