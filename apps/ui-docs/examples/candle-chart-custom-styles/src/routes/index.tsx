import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";

export const head = { title: "CandleChart: Tailwind CSS" };

// #region demo
const at = (i: number) => 93 + Math.sin(i / 19) * 2.4 + Math.sin(i / 5) * 0.7 + Math.sin(i * 2.3) * 0.16;
const START = Date.UTC(2026, 11, 24, 9);
const data: Candle[] = Array.from({ length: 300 }, (_, i) => {
  const [open, close] = [at(i), at(i + 1)];
  return { time: START + i * 60_000, open, close, high: Math.max(open, close) + 0.09, low: Math.min(open, close) - 0.08, volume: 20 + (i % 9) * 6 };
});

export function CustomStyles() {
  return (
    <div class="w-full max-w-xl rounded-3xl bg-surface-secondary p-5">
      <CandleChart
        class="[--candle-chart-down:var(--warning)] [--candle-chart-surface:var(--surface-secondary)] [--candle-chart-up:var(--accent)]"
        currency="EUR"
        data={data}
        height={280}
        label="Nine Harbours, Lisbon"
      >
        <CandleChart.Head>
          <CandleChart.Now class="text-center">
            <CandleChart.Note class="min-h-5" />
            <CandleChart.Price class="font-mono text-2xl" />
          </CandleChart.Now>
        </CandleChart.Head>
        <CandleChart.Body />
      </CandleChart>
    </div>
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
