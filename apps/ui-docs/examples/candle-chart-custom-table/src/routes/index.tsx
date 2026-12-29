import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "CandleChart: Custom table" };

// #region demo
const at = (i: number) => 93 + Math.sin(i / 19) * 2.4 + Math.sin(i / 5) * 0.7 + Math.sin(i * 2.3) * 0.16;
const START = Date.UTC(2026, 11, 24, 9);
const data: Candle[] = Array.from({ length: 300 }, (_, i) => {
  const [open, close] = [at(i), at(i + 1)];
  return { time: START + i * 60_000, open, close, high: Math.max(open, close) + 0.09, low: Math.min(open, close) - 0.08, volume: 20 + (i % 9) * 6 };
});

export function Volume() {
  return (
    <Card class="w-full max-w-xl p-5">
      <CandleChart currency="EUR" data={data} height={300} kind="table" label="Nine Harbours, Lisbon">
        <CandleChart.Head />
        <CandleChart.Body>
          <CandleChart.Plot />
          <CandleChart.Table
            head={({ defaultCells }) => (
              <>
                {defaultCells()}
                <th scope="col">Volume</th>
              </>
            )}
            rows={10}
          >
            {(candle, { defaultCells }) => (
              <>
                {defaultCells()}
                <td>{candle().volume}</td>
              </>
            )}
          </CandleChart.Table>
        </CandleChart.Body>
      </CandleChart>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Volume />
    </div>
  );
}
