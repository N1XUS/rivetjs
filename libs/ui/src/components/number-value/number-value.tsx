import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

import type { NumberValueVariants } from "../../../styles/src/components/number-value/index.ts";
import { numberValueVariants } from "../../../styles/src/components/number-value/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

/** The classes of all parts, made once. */
const SLOTS = numberValueVariants();

/** The number and how it is written. The names are those of `Intl.NumberFormat`. */
interface NumberValueFormatProps {
  /** The number to show. When it is live, only the text changes. */
  value: number | (() => number);
  /**
   * What the number is: a plain number, money, a share (0.5 is 50 %) or an amount with a unit. Not the inline
   * style.
   * @default "decimal"
   */
  style?: "decimal" | "currency" | "percent" | "unit";
  /** Code of the money, such as `"EUR"`. Needed with `style="currency"`. */
  currency?: string;
  /** Name of the unit, such as `"kilometer-per-hour"` or `"degree"`. Needed with `style="unit"`. */
  unit?: string;
  /** How large numbers are written, such as `"compact"` for 1.2M. @default "standard" */
  notation?: "standard" | "compact" | "scientific" | "engineering";
  /** When a plus or minus is shown, such as `"exceptZero"` for a change up or down. */
  signDisplay?: "auto" | "always" | "exceptZero" | "never" | "negative";
  /** Digits after the decimal sign that are always shown, with zeros at the end when needed. */
  minimumFractionDigits?: number;
  /** Digits after the decimal sign at most. The rest is rounded. */
  maximumFractionDigits?: number;
  /** The language it is written in, such as `"de-DE"`. Without it the one of the nearest `I18nProvider`. */
  locale?: string;
  /** More options of `Intl.NumberFormat`. They win over the props above. */
  formatOptions?: Intl.NumberFormatOptions;
}

/** Props of a number written the way the reader's language does it. */
interface NumberValueRootProps
  extends
    NumberValueFormatProps,
    Omit<JSX.IntrinsicElements["span"], "class" | "children" | "style" | "prefix">,
    NumberValueVariants {
  /** Text before the number, smaller and quieter than it. Not used together with children. */
  prefix?: Content;
  /** Text after the number, smaller and quieter than it. Not used together with children. */
  suffix?: Content;
  /**
   * The parts `Prefix`, `Value` and `Suffix` in your order, or a function that gets the written number and
   * returns what is shown.
   */
  children?: Content | ((formatted: string) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props that go to `Intl.NumberFormat` as they are. */
const OPTION_KEYS = [
  "style",
  "currency",
  "unit",
  "notation",
  "signDisplay",
  "minimumFractionDigits",
  "maximumFractionDigits",
] as const;

/** Writes the number as text, for a place that takes no element, such as a title. */
function formatNumberValue(props: NumberValueFormatProps, locale: string): string {
  const options: Record<string, unknown> = {};
  for (const key of OPTION_KEYS) if (props[key] !== undefined) options[key] = props[key];
  const extra = props.formatOptions;
  if (extra) Object.assign(options, extra);
  const v = props.value;
  return cachedIntl(Intl.NumberFormat, props.locale ?? locale, options as Intl.NumberFormatOptions).format(
    typeof v === "function" ? v() : v,
  );
}

/** What the number shares with the parts inside. */
interface NumberValueContextValue {
  /** The written number, `undefined` outside of a `NumberValue`. */
  readonly formatted?: string;
}
/** Connects the number with the parts inside. */
const NumberValueContext = createContext<NumberValueContextValue>({});

/** A number written the way the reader's language does it, as money, a share, an amount or short. */
const NumberValueRoot = (props: NumberValueRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isTabular", "prefix", "suffix"]);
  const [fmt, attrs] = splitLive(rest, [...OPTION_KEYS, "value", "locale", "formatOptions"]);
  const locale = useLocale().locale;
  const ctx: NumberValueContextValue = {
    /** Read again on every use, as the number is live. */
    get formatted() {
      return formatNumberValue(fmt as NumberValueFormatProps, locale);
    },
  };
  const children = local.children;
  /** What stands inside: your function, your parts, or prefix, number and suffix. */
  const body = (): JSX.Element => {
    if (typeof children === "function") {
      const render = children as (formatted: string) => Content;
      return <>{() => render(formatNumberValue(fmt as NumberValueFormatProps, locale))}</>;
    }
    if (children !== undefined && children !== null) return <>{children as Content}</>;
    return (
      <>
        {local.prefix !== undefined ? (
          <span class={SLOTS.prefix()} data-slot="number-value-prefix">
            {local.prefix}
          </span>
        ) : null}
        <span class={SLOTS.value()} data-slot="number-value-value">
          {formatNumberValue(fmt as NumberValueFormatProps, locale)}
        </span>
        {local.suffix !== undefined ? (
          <span class={SLOTS.suffix()} data-slot="number-value-suffix">
            {local.suffix}
          </span>
        ) : null}
      </>
    );
  };
  return (
    <Provider token={NumberValueContext} value={ctx}>
      <span
        class={numberValueVariants({ isTabular: local.isTabular }).base({ class: local.class })}
        data-slot="number-value"
        {...attrs}
      >
        {body()}
      </span>
    </Provider>
  );
};

/** Props of the parts that are drawn as a `span`. */
type NumberValuePartProps = Omit<JSX.IntrinsicElements["span"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Text before the number, smaller and quieter than it, for a place of its own among the parts. */
const NumberValuePrefix = (props: NumberValuePartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span class={composeSlotClassName(SLOTS.prefix, local.class)} data-slot="number-value-prefix" {...rest}>
      {local.children}
    </span>
  );
};

/** Text after the number, smaller and quieter than it, for a place of its own among the parts. */
const NumberValueSuffix = (props: NumberValuePartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span class={composeSlotClassName(SLOTS.suffix, local.class)} data-slot="number-value-suffix" {...rest}>
      {local.children}
    </span>
  );
};

/** The written number itself, for a `NumberValue` with parts of yours around it. */
const NumberValueValue = (props: Omit<NumberValuePartProps, "children">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const ctx = useContext(NumberValueContext);
  return (
    <span class={composeSlotClassName(SLOTS.value, local.class)} data-slot="number-value-value" {...rest}>
      {ctx.formatted}
    </span>
  );
};

export { NumberValueRoot, NumberValuePrefix, NumberValueValue, NumberValueSuffix, formatNumberValue };
export type { NumberValueRootProps, NumberValueFormatProps, NumberValuePartProps };
