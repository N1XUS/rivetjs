import { createDevice } from "@rivetjs/cdk/device";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { CameraTile } from "@rivetjs/ui/camera-tile";

import pine from "../assets/cover-pine.jpg?image";

export const head = { title: "CameraTile: No answer" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Yard() {
  const isLost = signal(true);
  // The motor of this cover is stuck: the lid comes down halfway, pale, and goes back.
  const cover = createDevice<boolean>({
    value: false,
    send: async () => {
      await wait(700);
      throw new Error("The cover does not move");
    },
  });
  const retry = async () => {
    await wait(700);
    throw new Error("No answer");
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <CameraTile
        id="yard"
        name="Back yard"
        now={NOW}
        timeZone="Europe/Kyiv"
        src={pine.src}
        alt="Pine trees behind the yard"
        events={[{ at: NOW - 3 * HOUR, text: "A delivery" }]}
        isUnanswered={isLost()}
        answeredAt={NOW - 0.3 * HOUR}
        onRetry={retry}
        cover={cover.state()}
        onCoverChange={(next) => cover.ask(next)}
        onTalkStart={() => {}}
      />
      <Button id="retry-hint" class="self-start" isDisabled={!isLost()} variant="secondary" onPress={() => isLost.set(false)}>
        Plug the camera in
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Yard />
    </div>
  );
}
