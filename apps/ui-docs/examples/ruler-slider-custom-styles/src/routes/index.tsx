import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export const head = { title: "RulerSlider: Custom Styles" };

// #region demo
export function Radio() {
  return (
    <RulerSlider
      id="dial"
      aria-label="Station"
      class="max-w-md rounded-2xl bg-stone-900 py-6 [--foreground:var(--color-stone-100)] [--muted:var(--color-stone-400)] [--ruler-slider-gap:9px] [--ruler-slider-line:1px] [--ruler-slider-major-height:32px] [--ruler-slider-minor-height:14px] [--ruler-slider-needle:var(--color-red-500)] [--ruler-slider-number-size:44px]"
      min={87.5}
      max={108}
      step={0.1}
      labelEvery={10}
      defaultValue={98.8}
    >
      <RulerSlider.Value>
        <RulerSlider.Unit class="text-xs tracking-widest">FM</RulerSlider.Unit>
        <RulerSlider.Number class="font-light" />
      </RulerSlider.Value>
      <RulerSlider.Scale />
    </RulerSlider>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Radio />
    </div>
  );
}
