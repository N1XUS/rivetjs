import { Icon } from "@rivetjs/kit/icon";
import { Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Reply, X } from "lucide";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import type { SwipeReplyButtonProps } from "./props.ts";
import { useQuote } from "./quote-context.ts";

const SLOTS = swipeReplyVariants();

/** Props of the icon at the start of the box. */
export interface SwipeReplyQuoteIconProps extends PartProps<"span"> {
  /** Your own icon in place of the arrow. @default an arrow */
  children?: Content;
}

/** The arrow of the message flies into it. */
export const SwipeReplyQuoteIcon = (props: SwipeReplyQuoteIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span
      aria-hidden="true"
      {...rest}
      class={composeSlotClassName(SLOTS.quoteIcon, local.class)}
      data-reply-quote-icon=""
    >
      {local.children ?? <Icon icon={Reply} />}
    </span>
  );
};

/** Props of the words in the box. */
export interface SwipeReplyQuoteBodyProps extends PartProps<"div"> {
  /** What is said about the message. @default `SwipeReply.QuoteAuthor` and `SwipeReply.QuoteText` */
  children?: Content;
}

/** Holds the words, which come in from the side when the box opens. */
export const SwipeReplyQuoteBody = (props: SwipeReplyQuoteBodyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="swipe-reply-quote-body"
      {...rest}
      class={composeSlotClassName(SLOTS.quoteBody, local.class)}
      data-reply-quote-text=""
    >
      {local.children ?? (
        <>
          <SwipeReplyQuoteAuthor />
          <SwipeReplyQuoteText />
        </>
      )}
    </div>
  );
};

/** Props of the author and of the text of the answered message. */
export interface SwipeReplyQuoteLineProps extends PartProps<"span"> {
  /** Your own words for this line. @default `author` or `text` of the box */
  children?: Content;
}

/** Who wrote the message. Without an `author` nothing is there. */
export const SwipeReplyQuoteAuthor = (props: SwipeReplyQuoteLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { shown } = useQuote("SwipeReply.QuoteAuthor");
  return (
    <Show when={local.children !== undefined || !!shown().author}>
      {() => (
        <span
          data-slot="swipe-reply-quote-author"
          {...rest}
          class={composeSlotClassName(SLOTS.quoteAuthor, local.class)}
          data-flight-line="author"
        >
          {local.children ?? shown().author}
        </span>
      )}
    </Show>
  );
};

/** One line of the message that is answered. */
export const SwipeReplyQuoteText = (props: SwipeReplyQuoteLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { shown } = useQuote("SwipeReply.QuoteText");
  return (
    <span
      data-slot="swipe-reply-quote-text"
      {...rest}
      class={composeSlotClassName(SLOTS.quoteText, local.class)}
      data-flight-line="text"
    >
      {local.children ?? shown().text}
    </span>
  );
};

/** The cross that ends the answer. */
export const SwipeReplyQuoteDismiss = (props: SwipeReplyButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { dismiss, label } = useQuote("SwipeReply.QuoteDismiss");
  return (
    <button
      type="button"
      data-slot="swipe-reply-quote-dismiss"
      aria-label={label()}
      {...rest}
      class={composeSlotClassName(SLOTS.quoteDismiss, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) dismiss();
      }}
    >
      {local.children ?? <Icon icon={X} />}
    </button>
  );
};
