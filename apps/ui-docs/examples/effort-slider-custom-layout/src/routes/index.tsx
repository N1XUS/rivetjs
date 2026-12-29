import { EffortSlider } from "@rivetjs/ui/effort-slider";

export const head = { title: "EffortSlider: Custom layout" };

// #region demo
function CustomLayout() {
  return (
    <EffortSlider class="max-w-xs" defaultValue="high">
      <EffortSlider.Header>
        <EffortSlider.Label>Thinking</EffortSlider.Label>
        <EffortSlider.Value class="ms-auto">{(level) => (level.badge ? `${level.label}, ${level.badge}` : level.label)}</EffortSlider.Value>
      </EffortSlider.Header>
      <EffortSlider.Track>
        <EffortSlider.Thumb />
      </EffortSlider.Track>
    </EffortSlider>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomLayout />
    </div>
  );
}
