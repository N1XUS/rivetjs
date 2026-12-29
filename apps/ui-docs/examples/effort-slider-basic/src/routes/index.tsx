import { EffortSlider } from "@rivetjs/ui/effort-slider";

export const head = { title: "EffortSlider: Usage" };

// #region demo
function Basic() {
  return <EffortSlider class="max-w-xs" />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}
