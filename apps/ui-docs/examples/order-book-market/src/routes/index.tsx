import { onCleanup, signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { CandleChart, type Candle } from "@rivetjs/ui/candle-chart";
import { Card } from "@rivetjs/ui/card";
import { OrderBook, type BookLevel } from "@rivetjs/ui/order-book";

export const head = { title: "OrderBook: Beside its chart" };

// #region demo
const START = Date.UTC(2026, 11, 24, 9);
const at = (i: number) => 101.2 + Math.sin(i / 14) * 0.4 + Math.sin(i / 3.1) * 0.12;
const data: Candle[] = Array.from({ length: 240 }, (_, i) => {
  const [open, close] = [at(i - 239), at(i - 238)];
  return { time: START + i * 60_000, open, close, high: Math.max(open, close) + 0.04, low: Math.min(open, close) - 0.04 };
});

/** Levels of two cents around a price; what waits on them changes a little, now on one, now on another. */
const side = (price: number, by: 1 | -1, tick: number): BookLevel[] => {
  const best = Math.round(price * 50) + by;
  return Array.from({ length: 6 }, (_, i) => {
    const level = best + by * i;
    return { price: level / 50, amount: 40 + ((level * 37) % 11) * 14 + (Math.floor((tick + level * 7) / 24) % 3) * 6 };
  });
};

export function Market() {
  const tick = signal(0);
  const isPaused = signal(false);
  const price = () => at(1 + tick() / 40);
  const last = signal<Candle>(data.at(-1)!);
  let timer: ReturnType<typeof setInterval> | undefined;
  clientEffect(
    () => {
      timer = setInterval(() => {
        if (isPaused()) return;
        tick.set(tick() + 1);
        const now = last();
        const time = START + (239 + Math.floor(tick() / 80)) * 60_000;
        const close = price();
        last.set(
          time > now.time
            ? { time, open: now.close, close, high: Math.max(now.close, close), low: Math.min(now.close, close) }
            : { ...now, close, high: Math.max(now.high, close), low: Math.min(now.low, close) },
        );
      }, 100);
    },
    { when: "visible" },
  );
  onCleanup(() => clearInterval(timer));
  return (
    <Card class="w-full max-w-md gap-5 p-5">
      <CandleChart currency="EUR" data={data} height={280} label={isPaused() ? "Fern & Co, stopped" : "Fern & Co, live"} last={last()} />
      <OrderBook
        asks={side(price(), 1, tick())}
        bids={side(price(), -1, tick())}
        currency="EUR"
        isPaused={isPaused()}
        label="Orders waiting"
        onPausedChange={(next) => isPaused.set(next)}
      />
    </Card>
  );
}
// #endregion demo

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Market />
    </div>
  );
}
