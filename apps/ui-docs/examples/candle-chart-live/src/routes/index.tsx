import { onCleanup, signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { clientEffect } from "@rivetjs/runtime/dom";
import { CandleChart, type Candle, type CandleChartKind } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";
import { Segment } from "@rivetjs/ui/segment";
import { ChartCandlestick, ChartLine, Table } from "lucide";

export const head = { title: "CandleChart: Live prices" };

// #region demo
const MINUTE = 60_000;
const START = Date.UTC(2026, 11, 24, 6);

/** Numbers that look like chance and are the same on the server and in the browser. */
function chance(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Your data comes from an API; here ten hours of it are made up. */
function past(): Candle[] {
  const next = chance(11);
  let price = 98;
  return Array.from({ length: 600 }, (_, i) => {
    const open = price;
    price += (next() - 0.495) * 0.32 + Math.sin(i / 70) * 0.03;
    const close = price;
    return {
      time: START + i * MINUTE,
      open,
      close,
      high: Math.max(open, close) + next() * 0.12,
      low: Math.min(open, close) - next() * 0.12,
      volume: 20 + next() * 80,
    };
  });
}

const data = past();

export function Coffee() {
  const last = signal<Candle>(data.at(-1)!);
  const size = signal("1");
  const kind = signal("candles");
  let timer: ReturnType<typeof setInterval> | undefined;
  clientEffect(
    () => {
      const next = chance(5);
      let ticks = 0;
      timer = setInterval(() => {
        const now = last();
        const price = now.close + (next() - 0.5) * 0.14;
        // Ten prices, then a new candle.
        last.set(
          ++ticks % 10
            ? { ...now, close: price, high: Math.max(now.high, price), low: Math.min(now.low, price), volume: now.volume! + 3 }
            : { time: now.time + MINUTE, open: now.close, close: price, high: Math.max(now.close, price), low: Math.min(now.close, price), volume: 6 },
        );
      }, 450);
    },
    { when: "visible" },
  );
  onCleanup(() => clearInterval(timer));
  return (
    <Card class="w-full max-w-2xl p-5">
      <CandleChart currency="EUR" data={data} kind={kind() as CandleChartKind} label="Coffee, a kilo in Trieste" last={last()} size={Number(size())}>
        <CandleChart.Head>
          <CandleChart.Now />
          <Segment aria-label="One candle is" selectedKey={size}>
            <Segment.Item id="1">1m</Segment.Item>
            <Segment.Item id="5">5m</Segment.Item>
            <Segment.Item id="15">15m</Segment.Item>
          </Segment>
          <Segment aria-label="Shown as" selectedKey={kind}>
            <Segment.Item aria-label="Candles" id="candles">
              <Icon icon={ChartCandlestick} />
            </Segment.Item>
            <Segment.Item aria-label="Line" id="line">
              <Icon icon={ChartLine} />
            </Segment.Item>
            <Segment.Item aria-label="Table" id="table">
              <Icon icon={Table} />
            </Segment.Item>
          </Segment>
        </CandleChart.Head>
        <CandleChart.Body />
      </CandleChart>
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Coffee />
    </div>
  );
}
