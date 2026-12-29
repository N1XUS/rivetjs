import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";
import { Bell, Newspaper } from "lucide";

export const head = { title: "CandleChart: Custom marks" };

// #region demo
const at = (i: number) => 93 + Math.sin(i / 19) * 2.4 + Math.sin(i / 5) * 0.7 + Math.sin(i * 2.3) * 0.16;
const START = Date.UTC(2026, 11, 24, 9);
const data: Candle[] = Array.from({ length: 300 }, (_, i) => {
  const [open, close] = [at(i), at(i + 1)];
  return { time: START + i * 60_000, open, close, high: Math.max(open, close) + 0.09, low: Math.min(open, close) - 0.08, volume: 20 + (i % 9) * 6 };
});

export function Alarm() {
  const alarm = signal(94);
  return (
    <Card class="w-full max-w-xl p-5">
      <CandleChart currency="EUR" data={data} height={320} label="Press the bell to raise the alarm">
        <CandleChart.Head />
        <CandleChart.Body>
          <CandleChart.Plot>
            <CandleChart.Mark class="border-t border-dashed border-foreground/50" price={93.2}>
              <span class="absolute bottom-0.5 left-2 text-xs text-muted">You paid 93.20</span>
            </CandleChart.Mark>
            <CandleChart.Mark class="flex justify-end pe-2" price={alarm()}>
              <button
                id="alarm"
                type="button"
                class="flex h-8 cursor-pointer items-center gap-1 rounded-full bg-accent px-3 text-xs font-medium text-accent-foreground tabular-nums"
                aria-label={`Alarm at ${alarm().toFixed(2)}, raise by 0.50`}
                onClick={() => alarm.set(alarm() >= 96 ? 93 : alarm() + 0.5)}
              >
                <Icon class="pointer-events-none size-3.5" icon={Bell} /> {alarm().toFixed(2)}
              </button>
            </CandleChart.Mark>
            <CandleChart.Mark class="flex flex-col items-center justify-end" time={START + 285 * 60_000}>
              <span class="grid size-6 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground">
                <Icon class="size-3.5" icon={Newspaper} />
              </span>
            </CandleChart.Mark>
            <CandleChart.NowButton />
          </CandleChart.Plot>
        </CandleChart.Body>
      </CandleChart>
    </Card>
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
