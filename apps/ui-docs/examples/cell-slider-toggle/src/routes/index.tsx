import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { CellSlider } from "@rivetjs/ui/cell-slider";
import { Fan, Volume2 } from "lucide";

export const head = { title: "CellSlider: On and off" };

// #region demo
const words = (value: number) => (value ? `${value}%` : "Off");

export function Ventilation() {
  const fan = signal(40);
  const volume = signal(0);
  return (
    <div class="flex w-full max-w-sm flex-col gap-2">
      <CellSlider id="fan" tap="toggle" icon={<Icon icon={Fan} />} label="Fan" keyStep={10} value={fan} valueLabel={words} />
      <div class="grid grid-cols-2 gap-2">
        <CellSlider id="volume" tap="toggle" shape="square" icon={<Icon icon={Volume2} />} label="Volume" onValue={30} value={volume} valueLabel={words} />
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Ventilation />
    </div>
  );
}
