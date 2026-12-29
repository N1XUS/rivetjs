import type { CurrencySwapOptions, CurrencySwapValue } from "@rivetjs/cdk/currency-swap";
import { formatMoney } from "@rivetjs/cdk/money";
import type { Signal } from "@rivetjs/reactivity";

import type { CurrencySwapContextValue } from "./context.ts";
import type { CurrencySwapRootProps } from "./root.tsx";
import { faces } from "./side-context.ts";
import type { SwapState } from "./swap-state.ts";

/** What the root holds and the controller reads or writes. */
interface ControllerSources extends Pick<CurrencySwapContextValue, "fieldLabel" | "label" | "locale"> {
  /** The live props of the root, read at the moment they are needed. */
  props: Pick<CurrencySwapRootProps, "isDisabled" | "isSilent" | "maxLength" | "onChange" | "rate" | "trend">;
  /** The value and what is shown of it. */
  state: SwapState;
  /** What a press did, for somebody who does not see it. */
  spoken: Signal<string>;
}

/** Connects the controller to the props and signals of the root. Getters keep a live prop live. */
export function createControllerOptions(sources: ControllerSources): CurrencySwapOptions {
  const { props, state, spoken, fieldLabel, label, locale } = sources;

  /** Says both amounts with their currencies, after another currency came to a side. */
  const speak = ({ amount, from, to }: CurrencySwapValue, received: number): void => {
    const paid = formatMoney(amount, { currency: from, locale: locale() });
    const got = formatMoney(received, { currency: to, locale: locale() });
    spoken.set(`${label("pay")} ${paid}, ${label("get")} ${got}`);
  };

  const options: CurrencySwapOptions = {
    get value() {
      return state.shown();
    },
    get locale() {
      return locale();
    },
    get isDisabled() {
      return props.isDisabled;
    },
    get isSilent() {
      return props.isSilent;
    },
    get maxLength() {
      return props.maxLength;
    },
    get trend() {
      return props.trend;
    },
    rate: (from, to) => props.rate(from, to),
    fieldLabel,
    onFace: (side, currency) => faces.get(side)?.(currency),
    onView: (next) => state.view.set(next),
    onChange(next, received) {
      const last = state.value();
      if (last.from !== next.from || last.to !== next.to) speak(next, received);
      state.set(next);
      props.onChange?.(next, received);
    },
  };
  return options;
}
