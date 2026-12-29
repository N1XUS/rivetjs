import type { AmountInputState } from "@rivetjs/cdk/amount-input";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";
import { useAmount, useLayoutPart } from "./context.ts";
import type { ButtonProps } from "./props.ts";

const SLOTS = amountInputVariants();

/** What a function child of `Submit` can read. */
export interface AmountSubmitState {
  /** The amount, formatted; empty as long as there is nothing to send. */
  amount: () => string;
  /** Where the amount stands: idle, sending or sent. */
  state: () => AmountInputState;
  /** Whether the last try did not go through. */
  hasFailed: () => boolean;
}

/** Props of the button that sends the amount. */
export interface AmountInputSubmitProps extends ButtonProps {
  /** On the button. It waits and gets its tick by itself. @default the words of `labels` */
  children?: Content | ((state: AmountSubmitState) => Content);
  /** The button that closes the result, in the same place. @default Done */
  done?: Content;
}

/** The button that sends: it closes to a circle, waits, and rises as the mark. */
export const AmountInputSubmit = (props: AmountInputSubmitProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "done", "onClick", "ref"]);
  const { error, first, label, send, sendable, state } = useLayoutPart("AmountInput.Submit");
  /** The words on the button when the app has none. */
  const words = (): string => (error() ? label("retry") : label("send")(sendable()));
  const submit: AmountSubmitState = { amount: sendable, state, hasFailed: () => !!error() };
  return (
    <>
      <span aria-hidden="true" class={SLOTS.halo()} data-amount-halo="" />
      <div class={SLOTS.actions()}>
        {local.done ?? <AmountInputDone />}
        <button
          type="button"
          data-slot="amount-input-send"
          {...rest}
          ref={local.ref}
          aria-hidden={state() === "sent" ? "true" : undefined}
          class={composeSlotClassName(SLOTS.send, local.class)}
          data-amount-send=""
          disabled={!first.isReady}
          onClick={(event) => {
            if (appFirst(local.onClick, event)) send();
          }}
        >
          <span class={SLOTS.face()} data-amount-face="">
            <span class={SLOTS.cut()} data-amount-cut="">
              <span class={SLOTS.paint()} data-amount-cut="">
                <span class={SLOTS.body()} data-amount-body="">
                  <span class={SLOTS.sendLabel()}>
                    {local.children === undefined ? words() : renderChildren(local.children, submit)}
                  </span>
                  <span aria-hidden="true" class={SLOTS.wait()}>
                    <SpinnerRoot color="current" aria-label={undefined} role="presentation" />
                  </span>
                  <span aria-hidden="true" class={SLOTS.check()}>
                    <Icon icon={Check} />
                  </span>
                </span>
              </span>
            </span>
          </span>
        </button>
      </div>
    </>
  );
};

/** Props of the button that closes the result. */
export interface AmountInputDoneProps extends Omit<ButtonProps, "hidden"> {
  /** Words of yours for the button. @default `labels.done` */
  children?: Content;
}

/** For `done` of `Submit`. It fills up until the result closes by itself. */
export const AmountInputDone = (props: AmountInputDoneProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label } = useAmount("AmountInput.Done");
  return (
    <button
      type="button"
      data-slot="amount-input-done"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.done, local.class)}
      data-amount-done=""
      hidden
    >
      <span aria-hidden="true" class={SLOTS.fill()} data-amount-fill="" />
      <span class={SLOTS.label()}>{local.children ?? label("done")}</span>
    </button>
  );
};
