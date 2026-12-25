import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export const head = { title: "RulerSlider: Timer" };

// #region demo
const PRESETS = [
  { minutes: 10, name: "Tea" },
  { minutes: 45, name: "Deep work" },
  { minutes: 90, name: "Film" },
];
const clock = (minutes: number): string => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;

export function Timer() {
  const minutes = signal(25);
  return (
    <div class="flex w-full max-w-md flex-col items-center gap-6">
      <RulerSlider
        id="timer"
        aria-label="Timer"
        max={180}
        labelEvery={15}
        class="[--ruler-slider-gap:8px]"
        formatValue={clock}
        valueText={(value) => `${value} minutes`}
        value={minutes}
      />
      <div id="presets" class="flex gap-3">
        <For each={PRESETS} by={(preset) => preset.name}>
          {(preset) => (
            <Button variant="tertiary" onPress={() => minutes.set(preset().minutes)}>
              {preset().name}
            </Button>
          )}
        </For>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Timer />
    </div>
  );
}
