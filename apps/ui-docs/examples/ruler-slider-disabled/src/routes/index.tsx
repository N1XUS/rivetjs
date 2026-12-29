import { RulerSlider } from "@rivetjs/ui/ruler-slider";

export const head = { title: "RulerSlider: Disabled" };

// #region demo
export function Locked() {
  return <RulerSlider aria-label="Target weight" class="max-w-md" min={40} max={120} unit="kg" defaultValue={68} isDisabled />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center py-6">
      <Locked />
    </div>
  );
}
