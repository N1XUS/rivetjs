import { computed, signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { Card } from "@rivetjs/ui/card";
import { ScrubChart, type ScrubReading } from "@rivetjs/ui/scrub-chart";
import { Segment } from "@rivetjs/ui/segment";
import { TrendChip } from "@rivetjs/ui/trend-chip";

export const head = { title: "ScrubChart: Price" };

// #region demo
/** A year of made-up prices, the same ones every time. */
const PRICES = (() => {
  const out: { label: string; value: number }[] = [];
  let seed = 11;
  let value = 142;
  for (let day = 0; day < 365; day++) {
    seed = (seed * 16807) % 2147483647;
    value = Math.max(80, value + (seed / 2147483647 - 0.47) * 5.4);
    const date = new Date(Date.UTC(2026, 0, 1 + day));
    out.push({ label: date.toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" }), value: Math.round(value * 100) / 100 });
  }
  return out;
})();
const DAYS: Record<string, number> = { week: 7, month: 30, year: 365 };

export function Price() {
  const range = signal<string | null>("month");
  const reading = signal<ScrubReading | null>(null);
  const data = computed(() => PRICES.slice(-DAYS[range() ?? "month"]!));
  const now = computed(() => {
    const points = data();
    const from = points[reading()?.from ?? 0]!;
    const to = points[reading()?.index ?? points.length - 1]!;
    return { value: to.value, change: ((to.value - from.value) / from.value) * 100, label: `${from.label} – ${to.label}` };
  });
  return (
    <Card id="price" class="w-full max-w-md gap-4">
      <Card.Header class="gap-1">
        <Card.Title class="text-sm font-medium text-muted">Aster Coffee</Card.Title>
        <span id="price-value" class="text-4xl font-semibold tracking-tight">
          <AnimatedNumber value={now().value} style="currency" currency="USD" />
        </span>
        <span class="flex items-center gap-2 text-sm text-muted tabular-nums">
          <TrendChip trend={now().change < 0 ? "down" : "up"} size="sm">
            {Math.abs(now().change).toFixed(1)}%
          </TrendChip>
          <span id="price-label">{now().label}</span>
        </span>
      </Card.Header>
      <Card.Content class="gap-4">
        <ScrubChart
          aria-label="Price of Aster Coffee"
          data={data()}
          showReadout={false}
          formatValue={(value) => `$${value.toFixed(2)}`}
          onScrub={(next) => reading.set(next)}
        />
        <Segment class="w-full" aria-label="Range" selectedKey={range}>
          <Segment.Item id="week" class="flex-1">
            Week
          </Segment.Item>
          <Segment.Item id="month" class="flex-1">
            Month
          </Segment.Item>
          <Segment.Item id="year" class="flex-1">
            Year
          </Segment.Item>
        </Segment>
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Price />
    </div>
  );
}
