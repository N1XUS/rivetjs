import { toneCss, type LightValue } from "@rivetjs/cdk/light-tone";
import { signal } from "@rivetjs/reactivity";
import { LightPad } from "@rivetjs/ui/light-pad";

export const head = { title: "LightPad: Usage" };

// #region demo
export function FloorLamp() {
  const light = signal<LightValue>({
    tone: { kind: "gradient", colors: ["hsb(335, 70%, 100%)", "hsb(7, 80%, 100%)", "hsb(40, 85%, 100%)"] },
    brightness: 0.7,
  });
  return (
    <div class="flex w-full max-w-sm flex-col gap-5">
      <div
        aria-hidden="true"
        class="h-2 rounded-full"
        style={{ background: toneCss(light().tone), opacity: String(0.15 + 0.85 * (light().brightness ?? 1)) }}
      />
      <LightPad id="lamp" label="Floor lamp" value={light} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <FloorLamp />
    </div>
  );
}
