import { ownPart } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import { attachOrderBook } from "@rivetjs/cdk/order-book";
import type { BookLevel, BookOrder, BookRow, OrderBookController } from "@rivetjs/cdk/order-book";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { Given } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { OrderBookContext } from "./context.ts";
import type { OrderBookContextValue } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { OrderBookHead } from "./head.tsx";
import { OrderBookLadder } from "./ladder.tsx";
import { createShownBook } from "./shown-book.ts";
import { createWriter } from "./writer.ts";
import type { WriterProps } from "./writer.ts";

const SLOTS = orderBookVariants();

/** What an app passes to `OrderBook` to show both sides and hear about marked orders. */
export interface OrderBookRootProps extends ElementProps<"div">, WriterProps {
  /** Who sells, best price first. Set both sides as often as they change: a frame shows the newest ones. */
  asks: readonly BookLevel[];
  /** Who buys, best price first. Set it together with `asks`. */
  bids: readonly BookLevel[];
  /** Rows on each side. Read once. @default 6 */
  levels?: number;
  /** An order that is being filled in somewhere else: the levels it would take are marked. */
  order?: Pick<BookOrder, "side" | "amount">;
  /** The order under the mouse, the finger or the keys; `null` when there is none. */
  onOrderChange?: (order: BookOrder | null) => void;
  /** A level was pressed, let go or chosen with Enter. */
  onPick?: (order: BookOrder) => void;
  /** Stops the book as it is, whatever changes. @default the button in the head decides */
  isPaused?: Given<boolean>;
  /** Whether it stands still at first, when the component decides. @default false */
  defaultPaused?: boolean;
  /** Called when the button in the head, or `setPaused`, stops or starts it. */
  onPausedChange?: (isPaused: boolean) => void;
  /** Height of a row in pixels. @default 25 */
  rowHeight?: number;
  /** Height of the place between the sides in pixels. @default 50 */
  middleHeight?: number;
  /** Turns off the haptic ticks while a finger slides. */
  isSilent?: boolean;
  /** What stands above the book, beside the pause button. */
  label?: Content;
  /** The parts, in your order, with anything of yours between them. @default Head and Ladder */
  children?: Content;
}

/** Holds the book and the marked order, and connects the parts inside to the behaviour. */
export const OrderBookRoot = (props: OrderBookRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "amountDigits",
    "asks",
    "bids",
    "children",
    "class",
    "currency",
    "defaultPaused",
    "digits",
    "formatAmount",
    "formatPrice",
    "isPaused",
    "isSilent",
    "label",
    "labels",
    "levels",
    "locale",
    "middleHeight",
    "onOrderChange",
    "onPausedChange",
    "onPick",
    "order",
    "ref",
    "rowHeight",
  ]);
  const writer = createWriter(local, useLocale().locale);
  const root = createRef<HTMLDivElement>();
  const levels = untrack(() => local.levels ?? 6);
  const { book, firstRows, setView } = createShownBook(local, levels);
  /** The rows of `OrderBook.Levels`, `null` until the controller hands them over. */
  const drawnRows = signal<readonly BookRow[] | null>(null);
  const isBegun = signal(false);
  /** How many `OrderBook.Levels` draw rows. */
  let lists = 0;

  /** Height of a row in pixels, for the first picture and the cdk. */
  const rowHeight = (): number => local.rowHeight ?? 25;
  /** Height of the place between the sides, for the first picture and the cdk. */
  const middleHeight = (): number => local.middleHeight ?? 50;

  let controller: OrderBookController | undefined;
  /** The ladder the controller holds. An app may take it away and draw it again. */
  let heldLadder: Element | null = null;
  let isGone = false;

  /** Gives the controller of the ladder in the page, attached at its first use. */
  const attach = (): OrderBookController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      const ladder = ownPart(element, "[data-order-book]", "[data-book-ladder]");
      if (ladder !== heldLadder) {
        controller?.destroy();
        controller = undefined;
        heldLadder = ladder;
      }
      if (controller) return controller;
      // Rows of a resumed page are ours before the cdk writes into them.
      if (lists) isBegun.set(true);
      const options = createControllerOptions({
        props: local,
        writer,
        levels,
        rowHeight,
        middleHeight,
        isPaused: book.isPaused,
        onRows: lists ? (rows) => drawnRows.set(rows) : undefined,
        onView: setView,
      });
      return (controller = attachOrderBook(element, options));
    });

  let lastStyle = untrack(writer.style);
  // Prices are live, so this starts when the book can be seen, not with the first touch.
  clientEffect(
    () => {
      void [
        local.asks,
        local.bids,
        local.order,
        local.currency,
        rowHeight(),
        middleHeight(),
        book.isPaused(),
      ];
      const style = writer.style();
      attach()?.refresh(style.some((part, i) => part !== lastStyle[i]));
      lastStyle = style;
    },
    { when: "visible" },
  );
  onCleanup(() => {
    isGone = true;
    controller?.destroy();
  });

  const context: OrderBookContextValue = {
    book,
    writer,
    attach,
    // Before it is seen for the first time nothing holds the old one.
    refresh() {
      if (controller) queueMicrotask(() => void (isGone || attach()));
    },
    label: () => local.label,
    levels,
    rowHeight,
    middleHeight,
    firstRows,
    words: () => writer.words(book.order(), book.gap()),
    wake: isBegun,
    drawRows() {
      lists++;
      onCleanup(() => void lists--);
      const first = untrack(firstRows);
      return () => drawnRows() ?? [...first.ask.toReversed(), ...first.bid];
    },
  };
  return (
    <div
      data-slot="order-book"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-order-book=""
    >
      <Provider token={OrderBookContext} value={context}>
        {local.children ?? (
          <>
            <OrderBookHead />
            <OrderBookLadder />
          </>
        )}
      </Provider>
    </div>
  );
};
