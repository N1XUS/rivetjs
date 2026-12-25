import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { Moon, Sunrise } from "lucide";

export const head = { title: "SceneButton: One does not answer" };

// #region demo
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Bedroom() {
  let isPluggedIn = false;
  const ceiling = createDevice({ value: 0.8, send: () => wait(300) });
  const blind = createDevice({ value: 1, send: () => wait(500) });
  const reading = createDevice({
    value: 0,
    async send() {
      await wait(900);
      if (isPluggedIn) return;
      isPluggedIn = true;
      throw new Error("No answer");
    },
  });
  const set = createScenes({
    morning: { name: "Morning", steps: [sceneStep("Blind", blind, 1), sceneStep("Ceiling", ceiling, 0.6), sceneStep("Reading lamp", reading, 0)] },
    night: { name: "Good night", steps: [sceneStep("Blind", blind, 0), sceneStep("Ceiling", ceiling, 0), sceneStep("Reading lamp", reading, 0.3)] },
  });
  return (
    <div class="flex w-full max-w-60 flex-col gap-3">
      <SceneButton.Group aria-label="Scenes" class="grid-cols-2">
        <SceneButton scene={set.scenes.morning} icon={<Icon icon={Sunrise} />} />
        <SceneButton id="night" scene={set.scenes.night} icon={<Icon icon={Moon} />} />
      </SceneButton.Group>
      <SceneButton.Status id="status" class="-mx-8" scenes={set}>
        All devices are online
      </SceneButton.Status>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bedroom />
    </div>
  );
}
