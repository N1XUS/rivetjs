import { Icon } from "@rivetjs/kit/icon";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { Clapperboard } from "lucide";

export const head = { title: "SceneButton: Custom layout" };

// #region demo
const slow = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function MovieNight() {
  const set = createScenes({
    movie: {
      name: "Movie night",
      steps: [
        sceneStep("Floor lamp", createDevice({ value: 0.6, send: slow(400) }), 0.2),
        sceneStep("Ceiling", createDevice({ value: 0.8, send: slow(700) }), 0),
        sceneStep("Blind", createDevice({ value: 1, send: slow(1100) }), 0),
      ],
    },
  });
  return (
    <SceneButton id="movie" class="min-h-0 w-full max-w-xs flex-row items-center justify-start gap-3" scene={set.scenes.movie}>
      {(scene) => (
        <>
          <SceneButton.Icon>
            <Icon icon={Clapperboard} />
          </SceneButton.Icon>
          <SceneButton.Label class="flex-1" />
          <span class="text-xs tabular-nums opacity-70">
            {scene.done()} of {scene.steps().length}
          </span>
        </>
      )}
    </SceneButton>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <MovieNight />
    </div>
  );
}
