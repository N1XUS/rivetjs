import { createDevice, createScenes, sceneStep } from "@rivetjs/cdk/device";
import type { Device } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { HomePlan } from "@rivetjs/ui/home-plan";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { Clapperboard, Moon, Sunrise } from "lucide";

import { HOME } from "../home.ts";

export const head = { title: "HomePlan: With scenes" };

// #region demo
/** Your request goes here. */
const slow = (ms: number) => () => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Evening() {
  let isStuck = true;
  const livingBlind = createDevice({
    value: 1,
    async send() {
      await slow(700)();
      if (!isStuck) return;
      isStuck = false;
      throw new Error("No answer");
    },
  });
  const devices: Record<string, Device<number>> = {
    floor: createDevice({ value: 0.6, send: slow(350) }),
    pendant: createDevice({ value: 0.8, send: slow(260) }),
    hall: createDevice({ value: 0.35, send: slow(200) }),
    bed: createDevice({ value: 0, send: slow(300) }),
    reading: createDevice({ value: 0, send: slow(420) }),
    livingBlind,
    kitchenBlind: createDevice({ value: 1, send: slow(500) }),
    bedroomBlind: createDevice({ value: 1, send: slow(600) }),
    door: createDevice({ value: 0, send: slow(300) }),
  };
  const step = (name: string, id: string, value: number) => sceneStep(name, devices[id]!, value);
  const set = createScenes({
    morning: {
      name: "Morning",
      steps: [step("Bedroom blind", "bedroomBlind", 1), step("Kitchen", "pendant", 0.8), step("Floor lamp", "floor", 0), step("Hall", "hall", 0)],
    },
    movie: {
      name: "Movie night",
      steps: [step("Kitchen", "pendant", 0), step("Floor lamp", "floor", 0.3), step("Hall", "hall", 0.15), step("Kitchen blind", "kitchenBlind", 0)],
    },
    night: {
      name: "Good night",
      steps: [
        step("Kitchen", "pendant", 0),
        step("Floor lamp", "floor", 0),
        step("Hall", "hall", 0.1),
        step("Reading lamp", "reading", 0.4),
        step("Blind", "livingBlind", 0),
        step("Bedroom blind", "bedroomBlind", 0),
      ],
    },
  });
  const states = () => Object.fromEntries(Object.entries(devices).map(([id, device]) => [id, device.state()]));
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <HomePlan
        plan={HOME}
        states={states()}
        onDevicePress={(id) => {
          const device = devices[id];
          if (device?.isUnanswered()) void device.retry();
          else void device?.ask(device.wanted() > 0 ? 0 : 0.8);
        }}
      />
      <SceneButton.Group aria-label="Scenes">
        <SceneButton scene={set.scenes.morning} icon={<Icon icon={Sunrise} />} />
        <SceneButton scene={set.scenes.movie} icon={<Icon icon={Clapperboard} />} />
        <SceneButton id="night" scene={set.scenes.night} icon={<Icon icon={Moon} />} />
      </SceneButton.Group>
      <SceneButton.Status id="status" scenes={set}>
        Everything answers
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
