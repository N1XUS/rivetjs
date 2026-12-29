import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { CellSwitch } from "@rivetjs/ui/cell-switch";
import { DoorLock } from "@rivetjs/ui/door-lock";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { DoorClosed, Moon } from "lucide";

export const head = { title: "DoorLock: Good Night" };

// #region demo
/** Your request goes here. These devices take their time. */
const slow = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Evening() {
  const kitchen = createDevice({ value: true, send: slow(300) });
  const porch = createDevice({ value: false, send: slow(400) });
  const door = createDevice({ value: false, send: slow(900) });
  // Both scenes lock the door. None opens it: that takes a hand on the lock.
  const set = createScenes({
    away: { name: "Leaving", steps: [sceneStep("Kitchen", kitchen, false), sceneStep("Porch", porch, false), sceneStep("Front door", door, true)] },
    night: { name: "Good night", steps: [sceneStep("Kitchen", kitchen, false), sceneStep("Porch", porch, true), sceneStep("Front door", door, true)] },
  });
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <DoorLock
        id="door"
        class="pb-3"
        size="sm"
        label="Front door"
        value={door.value}
        asked={door.asked}
        isUnanswered={door.isUnanswered}
        onChange={(isLocked) => void door.ask(isLocked)}
        onRetry={() => void door.retry()}
      />
      <CellSwitch label="Kitchen light" isSelected={kitchen.wanted()} onChange={(isOn) => void kitchen.ask(isOn)} />
      <CellSwitch label="Porch light" isSelected={porch.wanted()} onChange={(isOn) => void porch.ask(isOn)} />
      <SceneButton.Group aria-label="Scenes" class="grid-cols-2">
        <SceneButton scene={set.scenes.away} icon={<Icon icon={DoorClosed} />} />
        <SceneButton id="night" scene={set.scenes.night} icon={<Icon icon={Moon} />} />
      </SceneButton.Group>
      <SceneButton.Status id="status" scenes={set}>
        All devices are online
      </SceneButton.Status>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Evening />
    </div>
  );
}
