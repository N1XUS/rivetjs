import { Icon } from "@rivetjs/kit/icon";
import { RulerSlider } from "@rivetjs/ui/ruler-slider";
import { History } from "lucide";

export const head = { title: "RulerSlider: Goal and Range" };

// #region demo
const spoken = (value: number) => `${value} degrees, ${value < 70 ? "too cold" : value > 80 ? "too hot" : "right for green tea"}`;

export function Tea() {
  return (
    <RulerSlider
      id="tea"
      class="max-w-md [--ruler-slider-gap:14px]"
      aria-label="Water"
      min={60}
      max={100}
      unit="°C"
      defaultValue={78}
      valueText={spoken}
      marks={[
        { at: 70, to: 80 },
        { at: 73, children: <Icon icon={History} class="size-5 flex-none rounded-full bg-background p-0.5 text-accent" /> },
      ]}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Tea />
    </div>
  );
}
