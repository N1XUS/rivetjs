import { signal } from "@rivetjs/reactivity";
import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export const head = { title: "RulerSlider: Number Elsewhere" };

// #region demo
export function Walk() {
  const distance = signal(4);
  return (
    <div id="walk" class="flex w-full max-w-md flex-col gap-5">
      <p class="text-center text-sm">
        A walk of <span class="font-semibold tabular-nums">{distance().toFixed(1)} km</span>, about {Math.round(distance() * 12)} minutes
      </p>
      <RulerSlider
        size="sm"
        aria-label="Distance"
        max={30}
        step={0.5}
        labelEvery={4}
        showValue={false}
        formatLabel={(value) => `${value} km`}
        defaultValue={distance()}
        onChange={(value) => distance.set(value)}
        isSilent
      />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Walk />
    </div>
  );
}
