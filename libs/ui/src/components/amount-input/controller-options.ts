import type { AmountInputOptions, AmountInputState } from "@rivetjs/cdk/amount-input";
import { batch } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { AmountState } from "./amount-state.ts";
import type { AmountInputContextValue } from "./context.ts";
import type { AmountInputRootProps } from "./root.tsx";

/** What the root holds and the controller reads or writes. */
interface ControllerSources {
  /** The live props of the root, read at the moment they are needed. */
  props: Pick<
    AmountInputRootProps,
    "closeAfter" | "isDisabled" | "isSilent" | "maxLength" | "onChange" | "onSend" | "onStateChange"
  >;
  /** The amount and the balance, wherever they are held. */
  amount: AmountState;
  /** Where the amount stands, for the parts to read. */
  state: Signal<AmountInputState>;
  /** The words after a failed try, for the parts to read. */
  error: Signal<string>;
  /** Tells whether the last try failed, by what the controller wrote. */
  hasFailed: () => boolean;
  /** Looks up a text in the labels of the root. */
  label: AmountInputContextValue["label"];
}

/** Connects the controller to the props and signals of the root. Getters keep a live prop live. */
export function createControllerOptions(sources: ControllerSources): AmountInputOptions {
  const { props, amount, state, error, hasFailed, label } = sources;

  /** Finds the words for a failure, which an app may build from the error. */
  const failure = (reason: unknown): string => {
    const text = label("error");
    return typeof text === "function" ? text(reason) : text;
  };

  const options: AmountInputOptions = {
    get currency() {
      return amount.money().currency;
    },
    get locale() {
      return amount.money().locale;
    },
    get balance() {
      return amount.balance();
    },
    get maxLength() {
      return props.maxLength;
    },
    get isDisabled() {
      return props.isDisabled;
    },
    get isSilent() {
      return props.isSilent;
    },
    get closeAfter() {
      return props.closeAfter;
    },
    get onSend() {
      const { onSend } = props;
      if (!onSend) return undefined;
      return (sent: number) => {
        amount.startSending();
        return onSend(sent);
      };
    },
    onChange(next, typed) {
      batch(() => {
        error.set("");
        amount.set(next, typed);
      });
      props.onChange?.(next);
    },
    onStateChange(next, reason) {
      batch(() => {
        error.set(next === "idle" && hasFailed() ? failure(reason) : "");
        if (next === "sent") amount.bookSent();
        state.set(next);
      });
      props.onStateChange?.(next, reason);
    },
  };
  return options;
}
