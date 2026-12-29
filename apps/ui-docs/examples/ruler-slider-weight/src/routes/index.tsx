import { signal } from "@rivetjs/reactivity";
import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export const head = { title: "RulerSlider: Usage" };

// #region demo
export function Weight() {
  const weight = signal(72.5);
  const saved = signal(72.5);
  return (
    <div class="flex w-full max-w-md flex-col items-center gap-3">
      <RulerSlider
        id="weight"
        aria-label="Weight"
        class="[--ruler-slider-gap:10px]"
        min={40}
        max={120}
        step={0.5}
        labelEvery={10}
        unit="kg"
        value={weight}
        onChangeEnd={(value) => saved.set(value)}
      />
      <p id="weight-saved" class="text-sm text-muted">
        Saved: {saved().toFixed(1)} kg
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Weight />
    </div>
  );
}
