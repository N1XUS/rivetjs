import { signal } from "@rivetjs/reactivity";
import { NumberField } from "@rivetjs/ui/number-field";

export const head = { title: "NumberField: Pull the Label" };

// #region demo
export function PullTheLabel() {
  const radius = signal<number | null>(12);
  return (
    <div class="flex items-center gap-8">
      <NumberField class="w-36" isScrubbable label={<span id="radius-label">Corner, px</span>} maxValue={48} minValue={0} value={radius} />
      <div
        id="radius-preview"
        class="size-24 shrink-0 bg-accent"
        data-changed={radius() === 12 ? undefined : "true"}
        style={{ "border-radius": `${radius() ?? 0}px` }}
      />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <PullTheLabel />
    </div>
  );
}
