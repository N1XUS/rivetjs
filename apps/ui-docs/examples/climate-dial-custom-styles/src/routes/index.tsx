import { ClimateDial } from "@rivetjs/ui/climate-dial";

export const head = { title: "ClimateDial: Custom styles" };

// #region demo
export function Studio() {
  return (
    <ClimateDial id="climate" class="max-w-sm rounded-xl [--climate-dial-warm:#8b5cf6]" label="Studio temperature" defaultValue={22} room={18.5}>
      <ClimateDial.Light colors={{ heat: ["#a78bfa", "#8b5cf6", "#f0abfc"] }} />
      <ClimateDial.Dial />
      <ClimateDial.Stepper>
        <ClimateDial.DecrementButton class="rounded-xl" />
        <ClimateDial.Text class="font-medium" />
        <ClimateDial.IncrementButton class="rounded-xl" />
      </ClimateDial.Stepper>
    </ClimateDial>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Studio />
    </div>
  );
}
