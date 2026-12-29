import { signal } from "@rivetjs/reactivity";
import { ClimateDial } from "@rivetjs/ui/climate-dial";

export const head = { title: "ClimateDial: Without a plan" };

// #region demo
export function Bedroom() {
  const target = signal(18);
  return <ClimateDial id="climate" class="max-w-sm" label="Bedroom temperature" min={14} max={26} room={20.5} value={target} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bedroom />
    </div>
  );
}
