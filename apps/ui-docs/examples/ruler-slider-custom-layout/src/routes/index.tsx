import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { RulerSlider, useRulerSlider } from "@rivetjs/ui/ruler-slider";
import { Minus, Plus } from "lucide";

export const head = { title: "RulerSlider: Custom Layout" };

// #region demo
const MIN = 50;
const MAX = 250;

const Step = (props: { by: number; icon: IconNode; label: string }) => {
  const { value, set } = useRulerSlider();
  const isAtEnd = () => value() + props.by < MIN || value() + props.by > MAX;
  return (
    <Button isIconOnly variant="secondary" aria-label={props.label} isDisabled={isAtEnd()} onPress={() => set(value() + props.by)}>
      <Icon icon={props.icon} />
    </Button>
  );
};

export function Oven() {
  return (
    <RulerSlider
      id="oven"
      class="max-w-md [--ruler-slider-gap:12px]"
      aria-label="Oven"
      min={MIN}
      max={MAX}
      step={5}
      labelEvery={10}
      unit="°C"
      defaultValue={180}
    >
      <RulerSlider.Scale />
      <div class="flex w-64 items-center justify-between">
        <Step by={-5} icon={Minus} label="5 degrees less" />
        <RulerSlider.Value />
        <Step by={5} icon={Plus} label="5 degrees more" />
      </div>
    </RulerSlider>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Oven />
    </div>
  );
}
