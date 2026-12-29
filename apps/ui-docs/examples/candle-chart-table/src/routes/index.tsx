import { signal } from "@rivetjs/reactivity";
import { CandleChart, type Candle, type CandleChartKind } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "CandleChart: The same prices as a table" };

// #region demo
const at = (i: number) => 93 + Math.sin(i / 19) * 2.4 + Math.sin(i / 5) * 0.7 + Math.sin(i * 2.3) * 0.16;
const data: Candle[] = Array.from({ length: 300 }, (_, i) => {
  const [open, close] = [at(i), at(i + 1)];
  return { time: Date.UTC(2026, 11, 24, 9) + i * 60_000, open, close, high: Math.max(open, close) + 0.09, low: Math.min(open, close) - 0.08 };
});

export function Harbours() {
  const kind = signal<string | null>("candles");
  const read = signal<Candle | null>(null);
  return (
    <Card class="w-full max-w-xl gap-3 p-5">
      <CandleChart currency="EUR" data={data} height={320} kind={kind() as CandleChartKind} label="Nine Harbours, Lisbon" onRead={(candle) => read.set(candle)}>
        <CandleChart.Head>
          <CandleChart.Now />
          <Segment aria-label="Show as" selectedKey={kind} size="sm">
            <Segment.Item id="candles">Candles</Segment.Item>
            <Segment.Item id="line">Line</Segment.Item>
            <Segment.Item id="table">Table</Segment.Item>
          </Segment>
        </CandleChart.Head>
        <CandleChart.Body />
      </CandleChart>
      <p class="min-h-5 text-sm text-muted" id="swing">
        {read() ? `€${(read()!.high - read()!.low).toFixed(2)} from low to high` : "Rest a finger on a minute to see how far it went."}
      </p>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Harbours />
    </div>
  );
}
