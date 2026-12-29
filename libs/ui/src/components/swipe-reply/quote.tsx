import { moveQuote } from "@rivetjs/cdk/swipe-reply";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { swipeReplyVariants } from "../../../styles/src/components/swipe-reply/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { fieldAfter } from "./field-after.ts";
import { DEFAULT_QUOTE_LABELS } from "./labels.ts";
import type { SwipeReplyQuoteLabels } from "./labels.ts";
import { QuoteContext } from "./quote-context.ts";
import type { QuoteContextValue, QuotedMessage } from "./quote-context.ts";
import { SwipeReplyQuoteBody, SwipeReplyQuoteDismiss, SwipeReplyQuoteIcon } from "./quote-parts.tsx";

const SLOTS = swipeReplyVariants();

/** What an app passes to the box above the composer. */
export interface SwipeReplyQuoteProps extends PartProps<"div"> {
  /** The message that is being answered, one line of it. `null` or left out: the box is closed. */
  text?: string | null;
  /** Who wrote the message that is answered. */
  author?: string | null;
  /** Opens the box for a message without a text. @default `true` while there is a `text` */
  isOpen?: boolean;
  /** The cross was pressed: set `text` to `null`. The focus goes to the text field after the box. */
  onDismiss?: () => void;
  /** Gets the focus after the cross. @default the next text field after the box */
  focusTarget?: () => HTMLElement | null | undefined;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<SwipeReplyQuoteLabels>;
  /** Your own row in the open box. @default `SwipeReply.QuoteIcon`, `SwipeReply.QuoteBody` and `SwipeReply.QuoteDismiss` */
  children?: Content;
}

/** The box above the composer that shows what is answered. The arrow of the message that was pulled last flies into it. */
export const SwipeReplyQuote = (props: SwipeReplyQuoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "author",
    "children",
    "class",
    "focusTarget",
    "isOpen",
    "labels",
    "onDismiss",
    "ref",
    "text",
  ]);
  const box = createRef<HTMLDivElement>();
  /** Tells whether the box is open, by the prop or by its text. */
  const isOpen = (): boolean => local.isOpen ?? local.text != null;
  let last: QuotedMessage = {};
  /** Reads the message, and remembers it for a box that is closing. */
  const shown = (): QuotedMessage => (isOpen() ? (last = { text: local.text, author: local.author }) : last);

  let wasOpen = untrack(isOpen);
  let height = 0;
  clientEffect(
    () => {
      const isOn = isOpen();
      const element = box();
      if (!element || isOn === wasOpen) return;
      wasOpen = isOn;
      height = moveQuote(element, isOn, isOn ? 0 : height);
    },
    { when: "interaction" },
  );

  const context: QuoteContextValue = {
    shown,
    label: () => local.labels?.dismiss ?? DEFAULT_QUOTE_LABELS.dismiss,
    dismiss() {
      const element = untrack(box);
      const field = local.focusTarget ? local.focusTarget() : element && fieldAfter(element);
      local.onDismiss?.();
      field?.focus();
    },
  };
  return (
    <div
      data-slot="swipe-reply-quote"
      {...rest}
      ref={(element) => {
        (box as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.quote, local.class)}
      data-reply-quote=""
      data-open={isOpen() ? "" : undefined}
    >
      <div class={SLOTS.quoteBox()} data-slot="swipe-reply-quote-box">
        <Provider token={QuoteContext} value={context}>
          {local.children ?? (
            <>
              <SwipeReplyQuoteIcon />
              <SwipeReplyQuoteBody />
              <SwipeReplyQuoteDismiss />
            </>
          )}
        </Provider>
      </div>
    </div>
  );
};
