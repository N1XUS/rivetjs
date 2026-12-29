import type { BookRow, BookSide } from "@rivetjs/cdk/order-book";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useBook } from "./context.ts";
import { OrderBookMiddle } from "./middle.tsx";
import { OrderBookRow } from "./row.tsx";

const SLOTS = orderBookVariants();

/** Copied for the first levels of a book that was empty when it was drawn. */
const PATTERN: BookRow = {
  key: "",
  side: "ask",
  price: 0,
  amount: 0,
  index: 0,
  total: 0,
  share: 0,
  isReached: false,
};

/** Props of the box all levels stand in. */
export interface OrderBookLadderProps extends ElementProps<"div"> {
  /** In the order they are read: titles, `Levels` of the asks, the middle, `Levels` of the bids. @default all of it */
  children?: Content;
}

/** The levels of both sides with the middle between them. Fingers, mouse and keys go through them here. */
export const OrderBookLadder = (props: OrderBookLadderProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "onClick",
    "onPointerDown",
    "onPointerLeave",
    "onPointerMove",
    "ref",
    "style",
  ]);
  const { attach, firstRows, levels, middleHeight, refresh, rowHeight, words, writer } =
    useBook("OrderBook.Ladder");
  const first = untrack(firstRows);
  const isEmpty = !first.ask.length && !first.bid.length;
  return (
    <div class={SLOTS.body()}>
      <div
        aria-label={writer.label("book")}
        role="table"
        data-slot="order-book-ladder"
        {...rest}
        ref={(element) => {
          bindRef(element, local.ref as never);
          refresh();
        }}
        class={composeSlotClassName(SLOTS.ladder, local.class)}
        data-book-ladder=""
        style={{
          height: `${levels * rowHeight() * 2 + middleHeight()}px`,
          "--order-book-row": `${rowHeight()}px`,
          "--order-book-middle": `${middleHeight()}px`,
          ...styleOf(local.style),
        }}
        onClick={(event) => void (appFirst(local.onClick, event) && attach()?.press(event))}
        onPointerDown={(event) => void (appFirst(local.onPointerDown, event) && attach()?.press(event))}
        onPointerLeave={(event) => void (appFirst(local.onPointerLeave, event) && attach()?.hover(event))}
        onPointerMove={(event) => void (appFirst(local.onPointerMove, event) && attach()?.hover(event))}
      >
        {local.children ?? (
          <>
            <OrderBookTitles />
            {isEmpty ? <OrderBookRow aria-hidden="true" row={PATTERN} style={{ opacity: "0" }} /> : null}
            {first.ask.toReversed().map((row) => (
              <OrderBookRow row={row} />
            ))}
            <OrderBookMiddle />
            {first.bid.map((row) => (
              <OrderBookRow row={row} />
            ))}
          </>
        )}
      </div>
      <input
        type="range"
        aria-label={writer.label("depth")}
        aria-orientation="vertical"
        aria-valuetext={untrack(words)}
        class={SLOTS.input()}
        data-book-input=""
        max={levels}
        min={-levels}
        step={1}
        value={0}
        onBlur={() => attach()?.blur()}
        onInput={() => attach()?.input()}
        onKeyDown={(event) => attach()?.key(event)}
      />
    </div>
  );
};

/** Props of the names of the columns. */
export interface OrderBookTitlesProps extends ElementProps<"div"> {
  /**
   * More columns, after price and amount: `<span role="columnheader">Total</span>`. Only read out: the ladder begins with its
   * first row.
   */
  children?: Content;
}

/** Names the columns for a screen reader. Nobody sees them. */
export const OrderBookTitles = (props: OrderBookTitlesProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { writer } = useBook("OrderBook.Titles");
  return (
    <div role="row" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.titles, local.class)}>
      <span role="columnheader">{writer.label("price")}</span>
      <span role="columnheader">{writer.label("amount")}</span>
      {local.children}
    </div>
  );
};

/** Props of the rows of one side. */
export interface OrderBookLevelsProps {
  /** Which side of the book the rows are of. */
  side: BookSide;
  /** One level. It has to be an `OrderBook.Row`. @default (row) => <OrderBook.Row row={row()} /> */
  children?: (row: () => BookRow) => Content;
}

/** The rows of one side, for a ladder of your own. Draws no element itself. */
export const OrderBookLevels = (props: OrderBookLevelsProps): JSX.Element => {
  const rows = useBook("OrderBook.Levels").drawRows();
  const side = untrack(() => props.side);
  /** Finds a level by its key. One that is on its way out keeps the numbers it had last. */
  const rowOf = (key: string): (() => BookRow) => {
    let last = untrack(rows).find((row) => row.key === key)!;
    return () => (last = rows().find((row) => row.key === key) ?? last);
  };
  // By key, not by row: a row of the server whose item is another object is made again.
  return (
    <For
      each={rows()
        .filter((row) => row.side === side)
        .map((row) => row.key)}
      by={(key) => key}
    >
      {(key) => {
        const row = rowOf(untrack(key));
        return props.children ? props.children(row) : <OrderBookRow row={row()} />;
      }}
    </For>
  );
};
