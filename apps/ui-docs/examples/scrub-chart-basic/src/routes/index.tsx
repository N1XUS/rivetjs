import { Card } from "@rivetjs/ui/card";
import { ScrubChart } from "@rivetjs/ui/scrub-chart";

export const head = { title: "ScrubChart: Usage" };

// #region demo
const TEMPERATURES = [9, 8, 8, 7, 7, 8, 10, 12, 14, 16, 18, 19, 21, 22, 22, 21, 20, 18, 16, 15, 13, 12, 11, 10];
const DATA = TEMPERATURES.map((value, hour) => ({ label: `${String(hour).padStart(2, "0")}:00`, value }));
const degrees = (value: number): string => `${value} °C`;

export function Temperature() {
  return (
    <Card class="w-full max-w-md">
      <Card.Header>
        <Card.Title id="temperature-title">Temperature today</Card.Title>
      </Card.Header>
      <Card.Content>
        <ScrubChart
          id="temperature"
          aria-labelledby="temperature-title"
          data={DATA}
          formatValue={degrees}
          formatChange={(value, from) => `${value > from ? "+" : ""}${value - from} °C`}
        />
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Temperature />
    </div>
  );
}
