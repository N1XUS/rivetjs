import { ClimateDial } from "@rivetjs/ui/climate-dial";

export const head = { title: "ClimateDial: Fahrenheit" };

// #region demo
const PLAN = [
  { at: 7, value: 70, name: "for the day" },
  { at: 23, value: 64, name: "for the night" },
];

export function Porch() {
  return (
    <ClimateDial
      class="max-w-sm"
      label="Porch temperature"
      min={50}
      max={86}
      step={1}
      defaultValue={70}
      room={70}
      plan={PLAN}
      time={17.5}
      formatDegrees={(value) => `${Math.round(value)}°F`}
      formatHour={(hour) => `${hour % 12 || 12} ${hour % 24 < 12 ? "AM" : "PM"}`}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Porch />
    </div>
  );
}
