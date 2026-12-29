import { LightPad } from "@rivetjs/ui/light-pad";

export const head = { title: "LightPad: Custom Styles" };

// #region demo
export function StyledPad() {
  return (
    <LightPad
      id="styled"
      class="max-w-sm gap-4 [--light-pad-field-height:132px] [--light-pad-radius:8px]"
      label="Desk"
      defaultValue={{ tone: { kind: "color", color: "hsb(198, 65%, 100%)" }, brightness: 0.8 }}
    >
      <LightPad.Header>
        <LightPad.Title class="flex w-full items-baseline justify-between">
          <LightPad.Label class="text-sm" />
          <LightPad.Status class="font-mono text-xs" />
        </LightPad.Title>
      </LightPad.Header>
      <LightPad.Field />
      <LightPad.Presets class="justify-between">{(preset) => <LightPad.Preset preset={preset()} class="rounded-lg! after:rounded-xl!" />}</LightPad.Presets>
      <LightPad.Brightness class="rounded-lg" />
    </LightPad>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <StyledPad />
    </div>
  );
}
