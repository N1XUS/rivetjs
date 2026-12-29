import { Card } from "@rivetjs/ui/card";
import { ScrubChart } from "@rivetjs/ui/scrub-chart";

export const head = { title: "ScrubChart: Edge to edge" };

// #region demo
const DATA = [3120, 3080, 2990, 3410, 3380, 3295, 3610, 3540, 3490, 3720, 3655, 3980].map((value, i) => ({ label: `${i + 1} June`, value }));
const euro = (value: number) => value.toLocaleString("en", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export function Balance() {
  return (
    <Card class="w-full max-w-md overflow-hidden px-0 pb-0">
      <ScrubChart
        id="balance"
        class="[--scrub-chart-ground:24px] [--scrub-chart-height:160px]"
        isEdgeToEdge
        aria-label="Balance in June"
        data={DATA}
        formatValue={euro}
      >
        <ScrubChart.Readout class="px-6" />
        <ScrubChart.Plot class="mb-6" />
      </ScrubChart>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Balance />
    </div>
  );
}
