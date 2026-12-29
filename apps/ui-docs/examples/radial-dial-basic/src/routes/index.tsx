import { RadialDial } from "@rivetjs/ui/radial-dial";

export const head = { title: "RadialDial: Usage" };

// #region demo
export function Timer() {
  return <RadialDial aria-label="Timer" defaultValue={25} unit="minutes" />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Timer />
    </div>
  );
}
