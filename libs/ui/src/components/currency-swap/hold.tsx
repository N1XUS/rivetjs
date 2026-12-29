import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useSwap } from "./context.ts";
import type { SpanProps } from "./props.ts";

const SLOTS = currencySwapVariants();

/** Needs `holdFor`. The ring, and what `labels` say about it. */
export interface CurrencySwapHoldProps extends Omit<SpanProps, "children"> {}

/** Counts down how long the rate is held, and offers another try when no new one came. */
export const CurrencySwapHold = (props: CurrencySwapHoldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { hold, label } = useSwap("CurrencySwap.Hold");
  const { left, renew, state } = hold;
  const root = createRef<HTMLSpanElement>();
  const ring = createRef<SVGCircleElement>();
  /** Starts the countdown, unless it runs already. */
  const attach = (): void => hold.attach(root()!, ring());
  clientEffect(attach, { when: "visible" });
  onCleanup(hold.end);
  return (
    <span
      data-slot="currency-swap-hold"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.hold, local.class)}
      data-state={state()}
    >
      <svg aria-hidden="true" class={SLOTS.ring()} viewBox="0 0 28 28">
        <circle cx="14" cy="14" r="12" />
        <circle ref={ring} cx="14" cy="14" r="12" />
      </svg>
      {state() === "failed" ? (
        <button
          type="button"
          class={SLOTS.retry()}
          data-slot="currency-swap-retry"
          onClick={() => {
            attach();
            renew();
          }}
        >
          {label("failed")}
        </button>
      ) : (
        <span class={SLOTS.time()}>{state() === "loading" ? label("loading") : label("held")(left())}</span>
      )}
      <span class={SLOTS.hidden()} role="status">
        {state() === "failed" ? label("failed") : ""}
      </span>
    </span>
  );
};
