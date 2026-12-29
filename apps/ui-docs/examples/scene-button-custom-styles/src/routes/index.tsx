import { Icon } from "@rivetjs/kit/icon";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { signal } from "@rivetjs/reactivity";
import { Heater } from "lucide";

export const head = { title: "SceneButton: Custom styles" };

// #region demo
export function Sauna() {
  const isOn = signal(false);
  return (
    <SceneButton
      id="sauna"
      class="max-w-40 rounded-3xl bg-orange-100 p-4 text-orange-950 aria-pressed:bg-orange-600 aria-pressed:text-white"
      isOn={isOn}
      steps={isOn() ? ["done", "done", "asked"] : ["rest", "rest", "rest"]}
      onPress={() => isOn.set(!isOn())}
    >
      {() => (
        <>
          <SceneButton.Icon>
            <Icon icon={Heater} />
          </SceneButton.Icon>
          <SceneButton.Label class="text-base font-semibold">Sauna</SceneButton.Label>
          <SceneButton.Dots class="gap-1.5 [&>i]:size-2" />
        </>
      )}
    </SceneButton>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Sauna />
    </div>
  );
}
