import type { CurrencySwapValue } from "@rivetjs/cdk/currency-swap";
import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { CurrencySwapContext } from "./context.ts";
import type { CurrencySwapContextValue, CurrencySwapState, Role } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { currencyName, DEFAULT_LABELS } from "./labels.ts";
import type { CurrencySwapLabels } from "./labels.ts";
import { CurrencySwapPicks } from "./picks.tsx";
import type { DivProps } from "./props.ts";
import { createRateHold } from "./rate-hold.ts";
import type { HoldProps } from "./rate-hold.ts";
import { CurrencySwapRate } from "./rate.tsx";
import { CurrencySwapSides } from "./sides.tsx";
import { createSwapDriver } from "./swap-driver.ts";
import { createSwapState } from "./swap-state.ts";
import type { SwapProps } from "./swap-state.ts";

const SLOTS = currencySwapVariants();

/** What an app passes to `CurrencySwap` to give rates and hear about changes. */
export interface CurrencySwapRootProps extends Omit<DivProps, "children">, SwapProps, HoldProps {
  /** Called when somebody typed, turned the sides around or chose another currency. `received` is in the smallest unit of `to`. */
  onChange?: (value: CurrencySwapValue, received: number) => void;
  /** Gives the rate of the last days, oldest first: the small line beside the rate. */
  trend?: (from: string, to: string) => readonly number[];
  /** Buttons for the currency that is received. Leave it out for a picker of your own. */
  currencies?: readonly string[];
  /** Language the numbers are written in. @default the nearest I18nProvider */
  locale?: string;
  /** How many digits fit before the decimal sign. @default 9 */
  maxLength?: number;
  /** Keeps people from typing, turning and picking. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks for turns and picks. */
  isSilent?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<CurrencySwapLabels>;
  /** The parts, in a layout of yours. @default Sides, Rate, and Picks when there are `currencies` */
  children?: Content;
}

/** Holds the value and connects the parts inside to the behaviour. */
export const CurrencySwapRoot = (props: CurrencySwapRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "currencies",
    "defaultValue",
    "holdFor",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "maxLength",
    "onChange",
    "onExpire",
    "onHoldChange",
    "rate",
    "ref",
    "trend",
    "value",
  ]);
  const nearestLocale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const state = createSwapState(local);
  const spoken = signal("");

  /** The language for numbers: the prop, or the one around the component. */
  const locale = (): string => local.locale ?? nearestLocale;
  /** Looks up a text: the one of the app, or ours. */
  const label: CurrencySwapContextValue["label"] = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];
  /** Writes out the name of a currency, such as "US Dollar". */
  const nameOf = (currency: string): string => currencyName(currency, untrack(locale));
  /** Names a field after its side and its currency. */
  const fieldLabel = (currency: string, role: Role): string => `${label(role)}, ${nameOf(currency)}`;
  const options = createControllerOptions({ props: local, state, spoken, fieldLabel, label, locale });

  const { controller, drive, end, reconnect } = createSwapDriver(root, options);

  /** Shows a value that the app has set. */
  const showValue = (): void => {
    const next = state.value();
    drive((controls) => controls.show(next));
  };
  clientEffect(showValue, { when: "interaction" });
  /** Everything besides the amounts that the page is made of: the rate itself, and the language. */
  const frame = (): string => `${state.rateKey()},${locale()}`;
  let lastFrame = untrack(frame);
  /** Works everything out again after a new rate or another language. */
  const showFrame = (): void => {
    const next = frame();
    if (lastFrame !== next) drive((controls) => controls.refresh());
    lastFrame = next;
  };
  clientEffect(showFrame, { when: "interaction" });
  onCleanup(end);

  const hold = createRateHold(local, () => drive((controls) => controls.refresh()));
  const swap: CurrencySwapState = {
    value: state.shown,
    received: state.received,
    rate: state.rate,
    swap: () => drive((controls) => controls.swap()),
    pick: (currency, role) => drive((controls) => controls.pick(currency, role)),
    setAmount: (amount, role) => drive((controls) => controls.setAmount(amount, role)),
    hold: { state: hold.state, left: hold.left, renew: hold.renew },
  };
  const context: CurrencySwapContextValue = {
    swap,
    controller,
    label,
    locale,
    isDisabled: () => local.isDisabled,
    view: state.view,
    startSides: state.startSides,
    connectSides: reconnect,
    nameOf,
    fieldLabel,
    trend: () => local.trend,
    currencies: () => local.currencies,
    holdFor: () => local.holdFor,
    hold,
  };
  return (
    <div
      data-slot="currency-swap"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-currency-swap=""
      data-disabled={local.isDisabled ? "true" : undefined}
    >
      <Provider token={CurrencySwapContext} value={context}>
        {local.children ?? (
          <>
            <CurrencySwapSides />
            <CurrencySwapRate />
            {local.currencies ? <CurrencySwapPicks /> : null}
          </>
        )}
      </Provider>
      <span class={SLOTS.hidden()} data-slot="currency-swap-status" role="status">
        {spoken()}
      </span>
    </div>
  );
};
