import { signal } from "@rivetjs/reactivity";
import { EffortSlider } from "@rivetjs/ui/effort-slider";

export const head = { title: "EffortSlider: Own levels" };

// #region demo
const levels = [
  { id: "draft", label: "Draft", hint: "A first idea in seconds" },
  { id: "clean", label: "Clean", hint: "Checked once", badge: "Usual" },
  { id: "print", label: "Print", hint: "Every page checked twice", badge: "3× the time", tone: "warning" as const },
];

function OwnLevels() {
  const quality = signal("clean");
  return (
    <div class="grid w-full max-w-xs gap-4">
      <EffortSlider label="Quality" levels={levels} value={quality} />
      <p class="text-sm text-muted">Saved as "{quality()}"</p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OwnLevels />
    </div>
  );
}
