import { EffortSlider } from "@rivetjs/ui/effort-slider";

export const head = { title: "EffortSlider: Colours" };

// #region demo
function CustomStyles() {
  return (
    <EffortSlider
      class="max-w-xs [--effort-end:#ffd166] [--effort-from:#0b8f6a] [--effort-line:0.75rem] [--effort-knob:1.5rem] [--effort-to:#a5d64c] [--effort-via:#3fb950]"
      defaultValue="ultra"
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
