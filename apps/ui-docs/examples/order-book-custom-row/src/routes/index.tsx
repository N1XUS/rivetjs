import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { OrderBook, type BookLevel, type BookSide } from "@rivetjs/ui/order-book";
import { UserRound } from "lucide";

export const head = { title: "OrderBook: Custom row" };

// #region demo
const side = (from: number, by: number): BookLevel[] => [160, 45, 90, 30, 120, 75].map((amount, i) => ({ price: from + by * i, amount }));
const asks = side(101.24, 0.02);
const bids = side(101.22, -0.02);
const MINE = "bid 101.2";

export function Totals() {
  const opened = signal("");
  const Levels = (props: { side: BookSide }) => (
    <OrderBook.Levels side={props.side}>
      {(row) => (
        <OrderBook.Row class="grid grid-cols-3 justify-normal" row={row()}>
          {({ total }) => (
            <>
              <OrderBook.RowBar />
              <span class="relative flex items-center gap-1.5" role="cell">
                <OrderBook.RowPrice role={undefined} />
                {row().key === MINE && (
                  <button
                    type="button"
                    aria-label="Your order: 40"
                    class="touch-target relative grid size-5 place-items-center rounded-full bg-accent text-accent-foreground"
                    onClick={() => opened.set(`Order of 40 at ${row().price}`)}
                  >
                    <Icon class="pointer-events-none size-3" icon={UserRound} />
                  </button>
                )}
              </span>
              <OrderBook.RowAmount class="text-end" />
              <span class="relative text-end text-muted" role="cell">
                {total()}
              </span>
            </>
          )}
        </OrderBook.Row>
      )}
    </OrderBook.Levels>
  );
  return (
    <OrderBook class="max-w-sm" asks={asks} bids={bids} currency="EUR">
      <div aria-hidden="true" class="grid grid-cols-3 px-2.5 text-xs text-muted">
        <span>Price</span>
        <span class="text-end">Amount</span>
        <span class="text-end">Total</span>
      </div>
      <OrderBook.Ladder>
        <OrderBook.Titles>
          <span role="columnheader">Total</span>
        </OrderBook.Titles>
        <Levels side="ask" />
        <OrderBook.Middle />
        <Levels side="bid" />
      </OrderBook.Ladder>
      <p id="mine" class="min-h-5 text-sm text-muted">
        {opened()}
      </p>
    </OrderBook>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Totals />
    </div>
  );
}
