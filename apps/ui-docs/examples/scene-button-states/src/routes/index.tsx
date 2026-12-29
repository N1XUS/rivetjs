import { Icon } from "@rivetjs/kit/icon";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { Moon } from "lucide";

export const head = { title: "SceneButton: States" };

// #region demo
export function States() {
  return (
    <SceneButton.Group aria-label="States" class="w-full max-w-xs grid-cols-2">
      <SceneButton id="rest" icon={<Icon icon={Moon} />} steps={["rest", "rest", "rest"]}>
        Off
      </SceneButton>
      <SceneButton id="running" icon={<Icon icon={Moon} />} isOn steps={["done", "asked", "rest"]}>
        Running
      </SceneButton>
      <SceneButton id="on" icon={<Icon icon={Moon} />} isOn steps={["done", "done", "done"]}>
        On
      </SceneButton>
      <SceneButton id="off" icon={<Icon icon={Moon} />} isDisabled steps={["rest", "rest", "unanswered"]}>
        Disabled
      </SceneButton>
    </SceneButton.Group>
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
