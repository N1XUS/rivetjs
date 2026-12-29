import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { CandleChart, type Candle, useCandleChart } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";
import { TrendChip } from "@rivetjs/ui/trend-chip";
import { ZoomIn, ZoomOut } from "lucide";

export const head = { title: "CandleChart: Custom layout" };

// #region demo
const at = (i: number) => 93 + Math.sin(i / 19) * 2.4 + Math.sin(i / 5) * 0.7 + Math.sin(i * 2.3) * 0.16;
const START = Date.UTC(2026, 11, 24, 9);
const data: Candle[] = Array.from({ length: 300 }, (_, i) => {
  const [open, close] = [at(i), at(i + 1)];
  return { time: START + i * 60_000, open, close, high: Math.max(open, close) + 0.09, low: Math.min(open, close) - 0.08, volume: 20 + (i % 9) * 6 };
});
const share = data.at(-1)!.close / data[0]!.open - 1;

function Zoom() {
  const { zoom } = useCandleChart();
  return (
    <div class="flex gap-1">
      <Button isIconOnly aria-label="Further away" variant="tertiary" onPress={() => zoom(1 / 1.5)}>
        <Icon icon={ZoomOut} />
      </Button>
      <Button isIconOnly aria-label="Closer" variant="tertiary" onPress={() => zoom(1.5)}>
        <Icon icon={ZoomIn} />
      </Button>
    </div>
  );
}

function Reading() {
  const { reading } = useCandleChart();
  const candle = () => reading() ?? data.at(-1)!;
  return (
    <dl id="read" class="grid grid-cols-4 text-sm tabular-nums">
      {(["open", "high", "low", "close"] as const).map((name) => (
        <div>
          <dt class="text-xs text-muted capitalize">{name}</dt>
          <dd>{candle()[name].toFixed(2)}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Desk() {
  return (
    <Card class="w-full max-w-xl p-5">
      <CandleChart currency="EUR" data={data} height={300} label="Nine Harbours">
        <CandleChart.Head>
          <div class="flex items-center gap-2">
            <CandleChart.Price />
            <TrendChip trend={share < 0 ? "down" : "up"}>{(Math.abs(share) * 100).toFixed(1)}%</TrendChip>
          </div>
          <Zoom />
        </CandleChart.Head>
        <Reading />
        <CandleChart.Body />
      </CandleChart>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Desk />
    </div>
  );
}
