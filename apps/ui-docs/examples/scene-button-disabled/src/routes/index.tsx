import { Icon } from "@rivetjs/kit/icon";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { PartyPopper } from "lucide";

export const head = { title: "SceneButton: Disabled" };

// #region demo
export function Workshop() {
  const isRepaired = signal(false);
  const isOn = signal(false);
  return (
    <div class="flex w-40 flex-col gap-3">
      <SceneButton
        id="party"
        icon={<Icon icon={PartyPopper} />}
        isDisabled={!isRepaired()}
        isOn={isOn}
        steps={isOn() ? ["done", "done"] : ["rest", "rest"]}
        onPress={() => isOn.set(!isOn())}
      >
        Party
      </SceneButton>
      <Button id="done" size="sm" variant="secondary" onPress={() => isRepaired.set(!isRepaired())}>
        {isRepaired() ? "Work on it" : "Work is done"}
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Workshop />
    </div>
  );
}
