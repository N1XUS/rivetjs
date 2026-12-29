import { RadialDial } from "@rivetjs/ui/radial-dial";

export const head = { title: "RadialDial: Custom styles" };

// #region demo
export function Volume() {
  return (
    <RadialDial
      class="[--radial-dial-color:#d946ef] [--radial-dial-disc:var(--surface)] [--radial-dial-size:240px]"
      aria-label="Volume"
      max={10}
      labelEvery={5}
      defaultValue={7}
      valueText={(value) => `${value} of 10`}
    >
      <RadialDial.Value class="text-[#d946ef]" />
      <RadialDial.Below>
        <RadialDial.Unit class="font-medium">of 10</RadialDial.Unit>
      </RadialDial.Below>
    </RadialDial>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Volume />
    </div>
  );
}
