import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { EnergyFlow } from "@rivetjs/ui/energy-flow";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { SensorTile } from "@rivetjs/ui/sensor-tile";
import { Heater, Moon, Sun, Tv } from "lucide";

import { DAY, NOW, ZONE } from "../day.ts";

export const head = { title: "A home on one screen" };

// #region demo
const HOUR = 3_600_000;
const slow = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Home() {
  const heater = createDevice({ value: true, send: slow(400) });
  const tv = createDevice({ value: false, send: slow(700) });
  const scenes = createScenes({
    evening: { name: "Evening", steps: [sceneStep("Heater", heater, true), sceneStep("TV", tv, true)] },
    night: { name: "Night", steps: [sceneStep("Heater", heater, false), sceneStep("TV", tv, false)] },
  });
  return (
    <div class="flex w-full max-w-sm flex-col gap-4">
      <EnergyFlow id="energy" moments={DAY} now={NOW} timeZone={ZONE} />
      <SceneButton.Group aria-label="Scenes" class="grid-cols-2">
        <SceneButton id="evening" scene={scenes.scenes.evening} icon={<Icon icon={Sun} />} />
        <SceneButton id="night" scene={scenes.scenes.night} icon={<Icon icon={Moon} />} />
      </SceneButton.Group>
      <DeviceTile.Group aria-label="Devices">
        <DeviceTile
          id="heater"
          name="Heater"
          icon={<Icon icon={Heater} />}
          value={heater.value()}
          asked={heater.asked()}
          isUnanswered={heater.isUnanswered()}
          status={heater.value() ? "0.4 kW" : "Off"}
          onChange={(next) => void heater.ask(next)}
        />
        <DeviceTile
          id="tv"
          name="TV"
          icon={<Icon icon={Tv} />}
          value={tv.value()}
          asked={tv.asked()}
          isUnanswered={tv.isUnanswered()}
          status={tv.value() ? "82 W" : "Off"}
          onChange={(next) => void tv.ask(next)}
        />
      </DeviceTile.Group>
      <SensorTile.Group aria-label="Sensors" now={NOW} timeZone={ZONE}>
        <SensorTile
          name="Living room"
          history={(at) => 20.6 + Math.sin(at / (4 * HOUR))}
          comfort={[19.5, 22]}
          limits={[{ value: 23, side: "above", level: "warning", text: "warm" }]}
          valueText={(value) => `${Number(value).toFixed(1)}°`}
        />
        <SensorTile name="Garden" events={[{ from: NOW - 5 * HOUR, to: NOW - 4.8 * HOUR }]} labels={{ on: "Motion", off: "Quiet" }} />
      </SensorTile.Group>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4">
      <Home />
    </div>
  );
}
