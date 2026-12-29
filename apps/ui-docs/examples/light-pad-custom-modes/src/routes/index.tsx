import type { LightKind } from "@rivetjs/cdk/light-tone";
import { Icon } from "@rivetjs/kit/icon";
import { LightPad } from "@rivetjs/ui/light-pad";
import { Palette, Thermometer } from "lucide";

export const head = { title: "LightPad: Custom Modes" };

// #region demo
const MODES = [
  { kind: "white", icon: Thermometer },
  { kind: "color", icon: Palette },
] satisfies { kind: LightKind; icon: unknown }[];

export function ShelfLight() {
  return (
    <LightPad id="strip" class="max-w-sm" label="Shelf">
      <LightPad.Header />
      <LightPad.Modes>
        {MODES.map(({ kind, icon }) => (
          <LightPad.Mode kind={kind}>
            {(mode) => (
              <>
                <Icon class="size-4" icon={icon} />
                {mode.defaultChildren()}
              </>
            )}
          </LightPad.Mode>
        ))}
      </LightPad.Modes>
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
      <ShelfLight />
    </div>
  );
}
