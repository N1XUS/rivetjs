import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { CellSlider } from "@rivetjs/ui/cell-slider";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { Clapperboard, Moon, Sunrise } from "lucide";

export const head = { title: "SceneButton: Usage" };

// #region demo
/** Your request goes here. These devices take their time. */
const slow = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));
const PERCENT: Intl.NumberFormatOptions = { style: "percent" };

export function Scenes() {
  const floor = createDevice({ value: 0.6, send: slow(420) });
  const ceiling = createDevice({ value: 0.8, send: slow(260) });
  const hall = createDevice({ value: 0.35, send: slow(180) });
  const blind = createDevice({ value: 0.7, send: slow(600) });
  const steps = (values: [number, number, number, number]) => [
    sceneStep("Floor lamp", floor, values[0]),
    sceneStep("Ceiling", ceiling, values[1]),
    sceneStep("Hall", hall, values[2]),
    sceneStep("Blind", blind, values[3]),
  ];
  const set = createScenes({
    morning: { name: "Morning", steps: steps([0, 0, 0, 1]) },
    movie: { name: "Movie night", steps: steps([0.35, 0, 0.2, 0]) },
    night: { name: "Good night", steps: steps([0, 0, 0.1, 0]) },
  });
  const { morning, movie, night } = set.scenes;
  const devices = [
    { name: "Floor lamp", device: floor },
    { name: "Ceiling", device: ceiling },
    { name: "Hall", device: hall },
    { name: "Blind", device: blind },
  ];
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <SceneButton.Group aria-label="Scenes">
        <SceneButton scene={morning} icon={<Icon icon={Sunrise} />} />
        <SceneButton id="movie" scene={movie} icon={<Icon icon={Clapperboard} />} />
        <SceneButton scene={night} icon={<Icon icon={Moon} />} />
      </SceneButton.Group>
      <SceneButton.Status id="status" scenes={set}>
        All devices are online
      </SceneButton.Status>
      <div id="devices" class="flex flex-col gap-2">
        {devices.map(({ name, device }) => (
          <CellSlider label={name} maxValue={1} step={0.01} formatOptions={PERCENT} value={device.wanted()} onChange={(value) => void device.ask(value)} />
        ))}
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Scenes />
    </div>
  );
}
