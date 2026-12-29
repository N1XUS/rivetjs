import type { LightPreset, LightValue } from "@rivetjs/cdk/light-tone";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { LightPad } from "@rivetjs/ui/light-pad";
import { Plus } from "lucide";

export const head = { title: "LightPad: Your Own Ready Lights" };

// #region demo
export function KitchenLight() {
  const light = signal<LightValue>({ tone: { kind: "white", kelvin: 3400 }, brightness: 0.7 });
  const presets = signal<LightPreset[]>([
    { name: "Cooking", tone: { kind: "white", kelvin: 5000 } },
    { name: "Dinner", tone: { kind: "white", kelvin: 2400 } },
  ]);
  const keep = () => presets.update((all) => [...all, { name: `Mine ${all.length - 1}`, tone: light().tone }]);
  return (
    <LightPad id="kitchen" class="max-w-sm" label="Kitchen" value={light} presets={presets()} modes={["white"]}>
      <LightPad.Header />
      <LightPad.Field />
      <div class="flex items-start gap-3">
        <LightPad.Presets>
          {(preset) => (
            <LightPad.Preset preset={preset()} class="mb-6">
              {(state) => (
                <>
                  {state.defaultChildren()}
                  <span class="absolute top-full mt-1.5 text-xs whitespace-nowrap text-muted">{state.name()}</span>
                </>
              )}
            </LightPad.Preset>
          )}
        </LightPad.Presets>
        <Button id="keep" isIconOnly variant="tertiary" aria-label="Keep this light" onPress={keep}>
          <Icon icon={Plus} />
        </Button>
      </div>
      <LightPad.Brightness />
    </LightPad>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <KitchenLight />
    </div>
  );
}
