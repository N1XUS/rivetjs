import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { OrderBook, useOrderBook, type BookLevel } from "@rivetjs/ui/order-book";
import { Pause, Play } from "lucide";

export const head = { title: "OrderBook: Custom layout" };

// #region demo
const side = (from: number, by: number): BookLevel[] => [160, 45, 90, 30, 120, 75].map((amount, i) => ({ price: from + by * i, amount }));
const asks = side(101.24, 0.02);
const bids = side(101.22, -0.02);

function Foot() {
  const { isPaused, setPaused } = useOrderBook();
  return (
    <Button fullWidth id="pause" variant="secondary" onPress={() => setPaused(!isPaused())}>
      <Icon class="size-4" icon={isPaused() ? Play : Pause} />
      {isPaused() ? "Go on" : "Stop the prices"}
    </Button>
  );
}

const Gap = () => {
  const { gap, middle } = useOrderBook();
  return <>{((gap() / middle()) * 100).toFixed(2)} %</>;
};

export function Bare() {
  return (
    <OrderBook class="max-w-sm gap-4" asks={asks} bids={bids} currency="EUR">
      <OrderBook.Ladder>
        <OrderBook.Titles />
        <OrderBook.Levels side="ask" />
        <OrderBook.Middle class="border-y border-separator">
          <OrderBook.MiddlePrice class="text-lg" />
          <span id="gap" class="text-muted">
            <Gap />
          </span>
        </OrderBook.Middle>
        <OrderBook.Levels side="bid" />
      </OrderBook.Ladder>
      <Foot />
    </OrderBook>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bare />
    </div>
  );
}
