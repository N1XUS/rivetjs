import { createDevice } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { LightTile } from "@rivetjs/ui/light-tile";
import { LampCeiling, LampDesk, LampFloor, Lightbulb } from "lucide";

export const head = { title: "LightTile: Slow lamps" };

// #region demo
/** Your request goes here. */
const after = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Lamps() {
  let isPlugLoose = true;
  const lamps = {
    ceiling: { name: "Ceiling", icon: LampCeiling, ...createDevice({ value: 0.35, send: () => after(260) }) },
    floor: { name: "Floor lamp", icon: LampFloor, ...createDevice({ value: 0.6, send: () => after(900) }) },
    pendant: { name: "Pendant", icon: Lightbulb, ...createDevice({ value: 0.8, send: () => after(330) }) },
    reading: {
      name: "Reading lamp",
      icon: LampDesk,
      ...createDevice({
        value: 0,
        async send() {
          await after(1300);
          if (!isPlugLoose) return;
          isPlugLoose = false;
          throw new Error("No power");
        },
      }),
    },
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-2">
      {Object.entries(lamps).map(([id, lamp]) => (
        <LightTile
          id={id}
          shape="row"
          label={lamp.name}
          icon={<Icon icon={lamp.icon} />}
          value={lamp.value}
          asked={lamp.asked}
          isUnanswered={lamp.isUnanswered}
          onChange={(value) => void lamp.ask(value)}
          onRetry={() => void lamp.retry()}
        />
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Lamps />
    </div>
  );
}
