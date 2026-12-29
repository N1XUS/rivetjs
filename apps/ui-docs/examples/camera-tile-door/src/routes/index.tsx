import { createDevice } from "@rivetjs/cdk/device";
import { CameraTile } from "@rivetjs/ui/camera-tile";
import { DoorLock } from "@rivetjs/ui/door-lock";

import dune from "../assets/cover-dune.jpg?image";

export const head = { title: "CameraTile: At the front door" };

// #region demo
const MINUTE = 60_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

export function FrontDoor() {
  const lock = createDevice({ value: true, send: () => new Promise<void>((resolve) => setTimeout(resolve, 700)) });
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <CameraTile
        id="porch"
        name="Porch"
        now={NOW}
        span={3 * 60 * MINUTE}
        timeZone="Europe/Kyiv"
        src={dune.src}
        alt="The road in front of the house"
        events={[
          { at: NOW - 95 * MINUTE, text: "The post" },
          { at: NOW - 4 * MINUTE, text: "The bell rang", box: { x: 0.4, y: 0.3, width: 0.26, height: 0.5 } },
        ]}
        onTalkStart={() => {}}
      />
      <DoorLock
        id="lock"
        label="Front door"
        value={() => lock.value()}
        asked={() => lock.asked()}
        isUnanswered={() => lock.isUnanswered()}
        onChange={(next) => void lock.ask(next)}
        onRetry={() => void lock.retry()}
      />
    </div>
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
