import { Icon } from "@rivetjs/kit/icon";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { Moon } from "lucide";

export const head = { title: "SceneButton: Languages" };

// #region demo
export function Schlafzimmer() {
  const lamp = createDevice({ value: 0.6, send: () => new Promise<void>((resolve) => setTimeout(resolve, 500)) });
  const set = createScenes({ night: { name: "Gute Nacht", steps: [sceneStep("Lampe", lamp, 0)] } });
  return (
    <div lang="de" class="flex w-64 flex-col items-center gap-3">
      <SceneButton id="night" class="max-w-40" scene={set.scenes.night} icon={<Icon icon={Moon} />} />
      <SceneButton.Status
        id="status"
        scenes={set}
        labels={{
          running: (name, done, total) => `${name}: ${done} von ${total}`,
          on: (name) => `${name} läuft`,
          unanswered: (names) => (names.length === 1 ? `${names[0]} antwortet nicht` : `${names.length} Geräte antworten nicht`),
          changed: "Von Hand geändert",
          retry: "Noch einmal",
        }}
      >
        Alle Geräte sind da
      </SceneButton.Status>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Schlafzimmer />
    </div>
  );
}
