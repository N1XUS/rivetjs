import { Card } from "@rivetjs/ui/card";
import { ScrubChart } from "@rivetjs/ui/scrub-chart";

export const head = { title: "ScrubChart: Tailwind CSS" };

// #region demo
const DATA = [112, 118, 109, 121, 127, 124, 133].map((value, i) => ({ label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]!, value }));

export function CustomStyles() {
  return (
    <Card class="w-full max-w-sm">
      <ScrubChart
        aria-label="Price this week"
        class="gap-2 [--scrub-chart-color:var(--warning)] [--scrub-chart-dot:18px] [--scrub-chart-height:120px]"
        data={DATA}
        formatValue={(value) => `$${value}`}
      >
        <ScrubChart.Readout class="flex-row items-baseline justify-between">
          <ScrubChart.Value class="font-mono text-xl" />
          <ScrubChart.Change class="rounded-full bg-warning-soft px-2 py-0.5 text-xs text-warning-soft-foreground" />
        </ScrubChart.Readout>
        <ScrubChart.Plot />
      </ScrubChart>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
