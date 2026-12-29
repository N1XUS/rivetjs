import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play } from "lucide";

import { orderBookVariants } from "../../../styles/src/components/order-book/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useBook } from "./context.ts";

const SLOTS = orderBookVariants();

/** Props of the line above the book. */
export interface OrderBookHeadProps extends ElementProps<"div"> {
  /** What stands above the book, in your order. @default Label and PauseButton */
  children?: Content;
}

/** The line above the book: what it is about, and the button that stops it. */
export const OrderBookHead = (props: OrderBookHeadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="order-book-head"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.head, local.class)}
    >
      {local.children ?? (
        <>
          <OrderBookLabel />
          <OrderBookPauseButton />
        </>
      )}
    </div>
  );
};

/** Props of the name above the book. */
export interface OrderBookLabelProps extends ElementProps<"span"> {
  /** What the book is about. @default `label` of the book */
  children?: Content;
}

/** Says what the book is about. */
export const OrderBookLabel = (props: OrderBookLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label } = useBook("OrderBook.Label");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.label, local.class)}>
      {local.children ?? label()}
    </span>
  );
};

/** What a function child of `PauseButton` can read. */
interface OrderBookPauseState {
  /** Tells whether the book stands still. */
  isPaused: () => boolean;
}

/** Props of the button that stops the book. */
export interface OrderBookPauseButtonProps extends ElementProps<"button"> {
  /** What stands on the button, by its state. @default two icons that change places */
  children?: PartChildren<OrderBookPauseState>;
}

/** Stops the book, so that it can be read, and lets it run again. */
export const OrderBookPauseButton = (props: OrderBookPauseButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { book, writer } = useBook("OrderBook.PauseButton");
  const { isPaused, setPaused } = book;
  return (
    <button
      type="button"
      aria-label={writer.label("pause")}
      data-slot="order-book-pause"
      {...rest}
      ref={local.ref}
      aria-pressed={isPaused() ? "true" : "false"}
      class={composeSlotClassName(SLOTS.pause, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) setPaused(!untrack(isPaused));
      }}
    >
      {local.children === undefined ? (
        <>
          <Icon icon={Pause} />
          <Icon icon={Play} />
        </>
      ) : (
        renderChildren(local.children, { isPaused })
      )}
    </button>
  );
};
