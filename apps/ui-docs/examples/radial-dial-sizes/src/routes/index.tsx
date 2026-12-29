import { RadialDial } from "@rivetjs/ui/radial-dial";

export const head = { title: "RadialDial: Sizes" };

// #region demo
export function Sizes() {
  return (
    <div class="flex flex-wrap items-center justify-center gap-10">
      <RadialDial id="medium" aria-label="Oven timer" defaultValue={40} unit="minutes" />
      <RadialDial id="small" size="sm" aria-label="Egg timer" defaultValue={6} unit="minutes" />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Sizes />
    </div>
  );
}
