import type { LightKind, LightValue } from "@rivetjs/cdk/light-tone";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { LightPad } from "@rivetjs/ui/light-pad";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { LampCeiling, LampDesk, LampFloor, Lightbulb } from "lucide";

export const head = { title: "LightPad: Several lamps" };

// #region demo
export function Lamps() {
  const lamps = [
    { name: "Ceiling", icon: LampCeiling, modes: ["white"], light: signal<LightValue>({ tone: { kind: "white", kelvin: 3000 }, brightness: 0.4 }) },
    {
      name: "Floor lamp",
      icon: LampFloor,
      modes: ["white", "color", "gradient"],
      light: signal<LightValue>({ tone: { kind: "gradient", colors: ["hsb(166, 70%, 100%)", "hsb(194, 75%, 100%)", "hsb(238, 70%, 100%)"] }, brightness: 0.6 }),
    },
    {
      name: "Pendant",
      icon: Lightbulb,
      modes: ["white", "color"],
      light: signal<LightValue>({ tone: { kind: "color", color: "hsb(36, 85%, 100%)" }, brightness: 0.8 }),
    },
    { name: "Reading lamp", icon: LampDesk, modes: ["white"], light: signal<LightValue>({ tone: { kind: "white", kelvin: 2700 }, brightness: 0.3 }) },
  ] satisfies { name: string; icon: unknown; modes: LightKind[]; light: unknown }[];
  const chosen = signal(1);
  const lamp = () => lamps[chosen()]!;
  return (
    <LightPad id="lamp" class="max-w-sm" label={lamp().name} modes={lamp().modes} value={() => lamp().light()} onChange={(light) => lamp().light.set(light)}>
      <LightPad.Header>
        <LightPad.Title />
        <div role="group" aria-label="Lamp" class="flex">
          {lamps.map((lamp, index) => (
            <ToggleButton isIconOnly variant="ghost" aria-label={lamp.name} isSelected={chosen() === index} onChange={() => chosen.set(index)}>
              <Icon icon={lamp.icon} aria-hidden="true" />
            </ToggleButton>
          ))}
        </div>
      </LightPad.Header>
      <LightPad.Modes />
      <LightPad.Field />
      <LightPad.Presets />
      <LightPad.Brightness />
    </LightPad>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Lamps />
    </div>
  );
}
