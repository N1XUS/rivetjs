import { Icon } from "@rivetjs/kit/icon";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { Check, CircleAlert, Moon } from "lucide";

export const head = { title: "SceneButton: Custom status" };

// #region demo
export function Bedtime() {
  let tries = 0;
  const lamp = createDevice({ value: 0.6, send: () => new Promise<void>((resolve) => setTimeout(resolve, 300)) });
  const door = createDevice({
    value: false,
    async send() {
      await new Promise((resolve) => setTimeout(resolve, 700));
      if (++tries === 1) throw new Error("Out of reach");
    },
  });
  const set = createScenes({ night: { name: "Good night", steps: [sceneStep("Lamp", lamp, 0), sceneStep("Door", door, true)] } });
  return (
    <div class="flex w-64 flex-col items-center gap-3">
      <SceneButton id="night" class="max-w-40" scene={set.scenes.night} icon={<Icon icon={Moon} />} />
      <SceneButton.Status scenes={set}>
        {(status) => (
          <>
            <Icon icon={status.unanswered().length ? CircleAlert : Check} size={16} />
            <span id="line">{status.text() || "Everything is quiet"}</span>
            <SceneButton.RetryButton>Ask again</SceneButton.RetryButton>
          </>
        )}
      </SceneButton.Status>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bedtime />
    </div>
  );
}
