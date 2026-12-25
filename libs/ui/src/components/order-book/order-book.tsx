// OrderBook: what is for sale and what is wanted around a price, live. Slide over the levels to see what an order that deep costs.
// Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachOrderBook` of `@rivetjs/cdk/order-book`; this file is markup and words. After it is attached the cdk adds and
//   removes the rows itself, made after the first one.
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { decimalSign } from "@rivetjs/cdk/money";
import { attachOrderBook, bookKey, depthOf, orderFor } from "@rivetjs/cdk/order-book";
import type { BookLevel, BookOrder, OrderBookController } from "@rivetjs/cdk/order-book";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play } from "lucide";

import { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { formatQuote } from "../../utils/quote.ts";

const SLOTS = orderBookVariants();
/** Pixels: a row, and the place of the price between the sides. */
const ROW = 25;
const MIDDLE = 50;

interface OrderBookLabels {
  /** Name of the table. */
  book: string;
  price: string;
  amount: string;
  /** Name of the control that goes through the levels with keys. */
  depth: string;
  gap: (gap: string) => string;
  buy: (amount: string, cost: string) => string;
  sell: (amount: string, cost: string) => string;
  pause: string;
}

const LABELS: OrderBookLabels = {
  book: "Order book",
  price: "Price",
  amount: "Amount",
  depth: "Depth of an order",
  gap: (gap) => `Gap ${gap}`,
  buy: (amount, cost) => `Buy ${amount} for ${cost}`,
  sell: (amount, cost) => `Sell ${amount} for ${cost}`,
  pause: "Pause",
};

interface OrderBookRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** Who sells, best price first. Set both sides as often as they change: a frame shows the newest ones. */
  asks: readonly BookLevel[];
  /** Who buys, best price first. */
  bids: readonly BookLevel[];
  /** Rows on each side. Read once. @default 6 */
  levels?: number;
  /** An order that is being filled in somewhere else: the levels it would take are marked. */
  order?: { side: BookOrder["side"]; amount: number };
  /** The order under the mouse, the finger or the keys; `null` when there is none. */
  onOrderChange?: (order: BookOrder | null) => void;
  /** A level was pressed, let go or chosen with Enter. */
  onPick?: (order: BookOrder) => void;
  /** Stops all of it. @default the button in the head decides */
  isPaused?: boolean;
  onPausedChange?: (isPaused: boolean) => void;
  /** Digits after the decimal sign of a price. @default 2 */
  digits?: number;
  /** ISO 4217 code of what an order costs. */
  currency?: string;
  /** Language of the numbers. @default the nearest I18nProvider */
  locale?: string;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<OrderBookLabels>;
  /** What stands above the book, beside the pause button. */
  label?: Content;
  class?: string;
}

const OrderBookRoot = (props: OrderBookRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asks",
    "bids",
    "class",
    "currency",
    "digits",
    "isPaused",
    "isSilent",
    "label",
    "labels",
    "levels",
    "locale",
    "onOrderChange",
    "onPausedChange",
    "onPick",
    "order",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const words = <K extends keyof OrderBookLabels>(key: K): OrderBookLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const price = (value: number): string => formatQuote(value, { locale: locale(), digits: local.digits });
  const amount = (value: number): string => cachedIntl(Intl.NumberFormat, locale(), {}).format(value);
  const say = (order: BookOrder | null, gap: number): string =>
    order ? words(order.side)(amount(order.amount), formatQuote(order.cost, { locale: locale(), currency: local.currency })) : words("gap")(price(gap));
  const levels = untrack(() => local.levels ?? 6);
  const own = signal(false);
  const isPaused = (): boolean => local.isPaused ?? own();

  let book: OrderBookController | undefined;
  const attach = (): OrderBookController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (book ??= attachOrderBook(element, {
        get asks() {
          return untrack(() => local.asks);
        },
        get bids() {
          return untrack(() => local.bids);
        },
        get order() {
          return untrack(() => local.order);
        },
        get isPaused() {
          return untrack(isPaused);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get decimal() {
          return untrack(() => decimalSign(locale()));
        },
        levels,
        row: ROW,
        middle: MIDDLE,
        format: (value) => untrack(() => price(value)),
        formatAmount: (value) => untrack(() => amount(value)),
        words: (order, gap) => untrack(() => say(order, gap)),
        onOrder: (order) => local.onOrderChange?.(order),
        onPick: (order) => local.onPick?.(order),
      }));
    });
  // Prices are live, so this starts when the book can be seen, not with the first touch.
  clientEffect(
    () => {
      void [local.asks, local.bids, local.order, local.digits, local.currency, locale(), isPaused()];
      attach()?.refresh();
    },
    { when: "visible" },
  );
  onCleanup(() => book?.destroy());

  const first = untrack(() => {
    const [asks, bids] = [local.asks.slice(0, levels), local.bids.slice(0, levels)];
    const [askDepth, bidDepth] = [depthOf(asks), depthOf(bids)];
    const most = Math.max(1, askDepth.at(-1) ?? 0, bidDepth.at(-1) ?? 0);
    const given = local.order;
    const order = given && given.amount > 0 ? orderFor(given.side, given.side === "buy" ? asks : bids, given.amount) : null;
    const row = (side: "ask" | "bid", level: BookLevel, i: number) => ({
      side,
      key: bookKey(side, level.price),
      price: price(level.price),
      amount: amount(level.amount),
      isReached: order !== null && (order.side === "buy") === (side === "ask") && i < order.levels,
      place: `translateY(${side === "ask" ? (levels - 1 - i) * ROW : levels * ROW + MIDDLE + i * ROW}px)`,
      bar: `scaleX(${((side === "ask" ? askDepth : bidDepth)[i]! / most).toFixed(3)})`,
    });
    const [ask, bid] = [asks[0]?.price ?? 0, bids[0]?.price ?? 0];
    return {
      asks: asks.map((level, i) => row("ask", level, i)).toReversed(),
      bids: bids.map((level, i) => row("bid", level, i)),
      middle: price((ask + bid) / 2),
      words: say(order, ask - bid),
    };
  });
  const row = (level: (typeof first.asks)[number]): JSX.Element => (
    <div
      class={SLOTS.row()}
      data-book-level={level.key}
      data-reached={level.isReached ? "" : undefined}
      data-side={level.side}
      data-slot="order-book-row"
      role="row"
      style={{ transform: level.place }}
    >
      <span aria-hidden="true" class={SLOTS.bar()} data-book-bar="" style={{ transform: level.bar }} />
      <span class={SLOTS.price()} data-book-price="" role="cell">
        {level.price}
      </span>
      <span class={SLOTS.amount()} role="cell">
        <span class={SLOTS.number()} data-book-amount="">
          {level.amount}
        </span>
      </span>
    </div>
  );
  return (
    <div {...rest} ref={root} class={orderBookVariants().base({ class: local.class })} data-order-book="" data-slot="order-book">
      <div class={SLOTS.head()} data-slot="order-book-head">
        <span class={SLOTS.label()}>{local.label}</span>
        <button
          type="button"
          aria-label={words("pause")}
          aria-pressed={isPaused() ? "true" : "false"}
          class={SLOTS.pause()}
          data-slot="order-book-pause"
          onClick={() => {
            const next = !untrack(isPaused);
            own.set(next);
            local.onPausedChange?.(next);
          }}
        >
          <Icon icon={Pause} />
          <Icon icon={Play} />
        </button>
      </div>
      <div class={SLOTS.body()}>
        <div
          aria-label={words("book")}
          class={SLOTS.ladder()}
          data-book-ladder=""
          data-slot="order-book-ladder"
          role="table"
          style={{ height: `${levels * ROW * 2 + MIDDLE}px`, "--order-book-row": `${ROW}px`, "--order-book-middle": `${MIDDLE}px` }}
          onClick={(event) => attach()?.press(event)}
          onPointerDown={(event) => attach()?.press(event)}
          onPointerLeave={(event) => attach()?.hover(event)}
          onPointerMove={(event) => attach()?.hover(event)}
        >
          <div class={SLOTS.titles()} role="row">
            <span role="columnheader">{words("price")}</span>
            <span role="columnheader">{words("amount")}</span>
          </div>
          {first.asks.map(row)}
          <div class={SLOTS.middle()} role="row" style={{ top: `${levels * ROW}px` }}>
            <span role="cell">
              <span class={SLOTS.now()} data-book-middle="">
                {first.middle}
              </span>
            </span>
            <span class={SLOTS.words()} data-book-words="" role="cell">
              {first.words}
            </span>
          </div>
          {first.bids.map(row)}
        </div>
        <input
          type="range"
          aria-label={words("depth")}
          aria-orientation="vertical"
          aria-valuetext={first.words}
          class={SLOTS.input()}
          max={levels}
          min={-levels}
          step={1}
          value={0}
          onBlur={() => attach()?.blur()}
          onInput={() => attach()?.input()}
          onKeyDown={(event) => attach()?.key(event)}
        />
      </div>
    </div>
  );
};

export { OrderBookRoot };
export type { BookLevel, BookOrder, OrderBookLabels, OrderBookRootProps };
