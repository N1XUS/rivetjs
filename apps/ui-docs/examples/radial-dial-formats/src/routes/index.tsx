import { RadialDial } from "@rivetjs/ui/radial-dial";

export const head = { title: "RadialDial: Formats" };

// #region demo
const clock = (hour: number) => `${Math.floor(hour)}:${String((hour % 1) * 60).padStart(2, "0")}`;

export function Alarm() {
  return (
    <RadialDial
      aria-label="Alarm"
      min={6}
      max={22}
      step={0.25}
      stepsPerMark={1}
      labelEvery={16}
      defaultValue={7.5}
      formatValue={clock}
      formatLabel={(hour) => String(hour)}
      unit="wake up"
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Alarm />
    </div>
  );
}
