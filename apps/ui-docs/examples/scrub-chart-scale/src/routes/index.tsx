import { Card } from "@rivetjs/ui/card";
import { ScrubChart } from "@rivetjs/ui/scrub-chart";

export const head = { title: "ScrubChart: One scale" };

// #region demo
const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(2026, i).toLocaleDateString("en", { month: "long" }));
const CITIES = [
  { id: "lisbon", name: "Lisbon", days: [15, 18, 22, 28, 26, 18] },
  { id: "oslo", name: "Oslo", days: [0, 4, 16, 22, 16, 4] },
];

export function Climate() {
  return (
    <Card class="w-full max-w-sm gap-6">
      {CITIES.map((city) => (
        <div>
          <p class="text-sm font-medium">{city.name}</p>
          <ScrubChart
            id={city.id}
            class="[--scrub-chart-height:120px]"
            aria-label={`Warmest hour in ${city.name}`}
            data={city.days.map((value, month) => ({ label: `${month * 2 + 1}`, value }))}
            formatChange={(value, from) => `${value - from}°`}
            formatLabel={(month) => MONTHS[+month - 1]!}
            formatValue={(value) => `${value}°`}
            max={30}
            min={0}
          />
        </div>
      ))}
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Climate />
    </div>
  );
}
