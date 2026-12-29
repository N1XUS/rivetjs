import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";

export const head = { title: "CandleChart: Clock and language" };

// #region demo
const at = (i: number) => 93 + Math.sin(i / 19) * 2.4 + Math.sin(i / 5) * 0.7 + Math.sin(i * 2.3) * 0.16;
const START = Date.UTC(2026, 11, 24, 9);
const data: Candle[] = Array.from({ length: 300 }, (_, i) => {
  const [open, close] = [at(i) / 80, at(i + 1) / 80];
  return { time: START + i * 60_000, open, close, high: Math.max(open, close) + 0.001, low: Math.min(open, close) - 0.001, volume: 20 + (i % 9) * 6 };
});

export function Clocks() {
  return (
    <div class="grid w-full max-w-xl gap-6">
      <CandleChart
        id="berlin"
        data={data}
        digits={4}
        height={260}
        label="Euro in US-Dollar"
        labels={{ now: "Zu jetzt", open: "Beginn", high: "Hoch", low: "Tief", close: "Ende", chart: "Kurse, Kerze für Kerze" }}
        locale="de"
        timeZone="Europe/Berlin"
      />
      <CandleChart
        id="boston"
        data={data}
        formatPrice={(price) => price.toFixed(3)}
        formatTime={(time) => new Date(time).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" })}
        height={260}
        label="Euro in US dollars"
      />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Clocks />
    </div>
  );
}
