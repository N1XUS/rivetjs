import { attachAmountInput } from "@rivetjs/cdk/amount-input";
import type { AmountInputController, AmountInputState } from "@rivetjs/cdk/amount-input";
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { decimalSign } from "@rivetjs/cdk/money";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { createAmountState } from "./amount-state.ts";
import type { AmountProps, AmountState } from "./amount-state.ts";
import { AmountInputContext } from "./context.ts";
import type { AmountInputContextValue, FirstLook } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { AmountInputLabels } from "./labels.ts";
import { Layout } from "./layout.tsx";
import type { DivProps } from "./props.ts";

const SLOTS = amountInputVariants();

/** What an app passes to `AmountInput` to hold an amount and send it. */
export interface AmountInputRootProps extends Omit<DivProps, "onChange">, AmountProps {
  /** Called with every key, with the amount in the smallest unit. */
  onChange?: (amount: number) => void;
  /** Sends the amount. The button waits for the promise; when it is rejected the amount stays. Without it there is no button. */
  onSend?: (amount: number) => unknown;
  /** Called with `"idle"`, `"sending"` and `"sent"`. After a failure it is `"idle"` again, with the error. */
  onStateChange?: (state: AmountInputState, error?: unknown) => void;
  /** Milliseconds until the result closes by itself; `0` leaves it open. It never closes by itself with reduced motion. @default 4200 */
  closeAfter?: number;
  /** Shows our keypad. Without it people type with the keyboard of the device. @default true */
  showKeypad?: boolean;
  /** How many digits fit before the decimal sign. @default 7 */
  maxLength?: number;
  /** Name in a form. The form gets what was typed, `12.50` or `12,50`. */
  name?: string;
  /** Keeps people from typing and sending. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks for keys, sending and refusals. */
  isSilent?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<AmountInputLabels>;
  /**
   * Without a part of ours in it: stands above the amount, who gets it. With one, `<AmountInput.Value />` and so on, it is the whole
   * layout: only what you write is there. The first part has to be there from the start, not inside a `Show` that opens later.
   */
  children?: Content;
}

/** Holds the amount and connects the parts inside to the behaviour. */
export const AmountInputRoot = (props: AmountInputRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "balance",
    "children",
    "class",
    "closeAfter",
    "currency",
    "defaultValue",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "maxLength",
    "name",
    "onChange",
    "onSend",
    "onStateChange",
    "ref",
    "showKeypad",
    "style",
    "value",
  ]);
  const amount = createAmountState(local, useLocale().locale);
  const noteId = resumedId();
  const root = createRef<HTMLDivElement>();
  const state = signal<AmountInputState>("idle");
  const error = signal("");
  /** Looks up a text: the one of the app, or ours. */
  const label: AmountInputContextValue["label"] = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];

  /** Tells whether the last try failed, which the controller writes on the root. */
  const hasFailed = (): boolean => !!root()?.hasAttribute("data-failed");
  const options = createControllerOptions({ props: local, amount, state, error, hasFailed, label });

  let attached: AmountInputController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const controller = (): AmountInputController | undefined => {
    const element = root();
    return element && (attached ??= attachAmountInput(element, options));
  };
  /** Does something with the behaviour, without tying the effect that asks for it to our props. */
  const drive = (action: (controller: AmountInputController) => void): void =>
    untrack(() => {
      const driven = controller();
      if (driven) action(driven);
    });

  clientEffect(
    () => {
      const next = amount.value();
      drive((input) => input.show(next));
    },
    { when: "interaction" },
  );
  /** Everything besides the amount that number and button are made of. */
  const frame = (): string =>
    [amount.money().currency, amount.money().locale, local.balance, local.isDisabled].join();
  let lastFrame = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (lastFrame !== next) drive((input) => input.refresh());
      lastFrame = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => attached?.destroy());

  const first = untrack(() => firstLook(amount, !!local.isDisabled));
  let lastSent = "";
  const context: AmountInputContextValue = {
    ...amount,
    state,
    error,
    type: (key) => drive((input) => input.type(key)),
    take: (next) => drive((input) => input.take(next)),
    send: () => drive((input) => input.send()),
    close: () => drive((input) => input.close()),
    controller,
    label,
    noteId,
    name: () => local.name,
    isDisabled: () => !!local.isDisabled,
    hasKeypad: () => local.showKeypad !== false,
    canSend: () => !!local.onSend,
    overText: () => (amount.isOver() ? label("over")(amount.missingText()) : ""),
    // The amount is empty again before the words have faded.
    sent: () => (state() === "sent" ? (lastSent = amount.shortText()) : lastSent),
    first,
    hasParts: false,
  };
  return (
    <div
      data-slot="amount-input"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={amountInputVariants().base({ class: local.class })}
      data-amount-input=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-empty={first.isEmpty ? "" : undefined}
      data-over={first.isOver ? "" : undefined}
      style={{
        ...keptStyle(root(), { "--amount-input-length": String(first.shown.length) }),
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      <Provider token={AmountInputContext} value={context}>
        <Layout>{local.children}</Layout>
      </Provider>
      <span class={SLOTS.hidden()} role="status" data-slot="amount-input-status">
        {announcement(context)}
      </span>
    </div>
  );
};

/** Works out what the server draws. From the first press on, the controller writes these parts. */
const firstLook = (amount: AmountState, isDisabled: boolean): FirstLook => ({
  shown: amount.text(),
  typed: amount.typed().replace(".", decimalSign(amount.money().locale)),
  isEmpty: amount.isEmpty(),
  isOver: amount.isOver(),
  isReady: !isDisabled && amount.value() > 0 && !amount.isOver(),
});

/** What a screen reader says about the state of the amount. */
const announcement = ({ balanceText, error, label, overText, state }: AmountInputContextValue): string => {
  if (state() === "sending") return label("sending");
  if (state() !== "sent") return error() || overText();
  const balance = balanceText();
  return [label("sent"), balance && `${label("balance")} ${balance}`].filter(Boolean).join(". ");
};
