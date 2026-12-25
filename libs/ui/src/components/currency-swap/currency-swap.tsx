// CurrencySwap: an amount in two currencies that change places. Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachCurrencySwap` + `attachRateHold` of `@rivetjs/cdk/currency-swap`; this file is markup, words and who holds the
//   value. The rate comes from the app: `rate(from, to)` is asked again whenever something changes.
// - Each side keeps its currency and travels. After the first press the cdk writes amounts, letters, rate and roles; the server renders
//   them from the first value.
// - Only `holdFor` runs without a touch, and only while the card can be seen.
import { attachCurrencySwap, attachRateHold, formatRate, trendPath, trendPoints } from "@rivetjs/cdk/currency-swap";
import type { CurrencySwapController, CurrencySwapValue, RateHoldController, RateHoldState } from "@rivetjs/cdk/currency-swap";
import { useLocale } from "@rivetjs/cdk/i18n";
import { amountText, convertMinor, currencySymbol, decimalSign, formatMoney } from "@rivetjs/cdk/money";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Icon } from "@rivetjs/kit/icon";
import { ArrowDownUp } from "lucide";

import { currencySwapVariants } from "../../../styles/src/components/currency-swap/index.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = currencySwapVariants();

interface CurrencySwapLabels {
  pay: string;
  get: string;
  /** Name of the button between the sides. */
  swap: string;
  /** Name of the group of currencies. */
  currencies: string;
  /** Under the rate, while it is held. */
  held: (seconds: number) => string;
  /** Under the rate, while `onExpire` runs. */
  loading: string;
  /** `onExpire` was rejected. A press tries again. */
  failed: string;
}

const LABELS: CurrencySwapLabels = {
  pay: "You pay",
  get: "You get",
  swap: "Swap currencies",
  currencies: "Currency you get",
  held: (seconds) => `Held for ${seconds} ${seconds === 1 ? "second" : "seconds"}`,
  loading: "Getting a new rate",
  failed: "No new rate. Try again",
};

interface CurrencySwapRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** What is paid, in which currency, and what is received. `amount` is in the smallest unit of `from`. */
  value?: CurrencySwapValue | Signal<CurrencySwapValue> | (() => CurrencySwapValue);
  defaultValue?: CurrencySwapValue;
  /** Typed, turned around or another currency. `received` is in the smallest unit of `to`. */
  onChange?: (value: CurrencySwapValue, received: number) => void;
  /** How much of `to` one `from` is. */
  rate: (from: string, to: string) => number;
  /** The rate of the last days, oldest first: the small line beside the rate. */
  trend?: (from: string, to: string) => readonly number[];
  /** Buttons for the currency that is received. Leave it out for a picker of your own. */
  currencies?: readonly string[];
  /** Seconds a rate is held. The ring counts them down, and `onExpire` gets a new rate. */
  holdFor?: number;
  /** The time is over. The count starts again when the promise is done. */
  onExpire?: () => unknown;
  /** Language of the numbers. @default the nearest I18nProvider */
  locale?: string;
  /** Digits before the decimal sign. @default 9 */
  maxLength?: number;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<CurrencySwapLabels>;
  class?: string;
}

/** The line is drawn in this box. */
const LINE = [96, 40] as const;

interface HoldProps {
  seconds: number;
  onExpire: (() => unknown) | undefined;
  onRenewed: () => void;
  words: <K extends keyof CurrencySwapLabels>(key: K) => CurrencySwapLabels[K];
}

const CurrencySwapHold = (props: HoldProps): JSX.Element => {
  const root = createRef<HTMLSpanElement>();
  const ring = createRef<SVGCircleElement>();
  const left = signal(untrack(() => props.seconds));
  const state = signal<RateHoldState>("held");
  let hold: RateHoldController | undefined;
  const attach = (): RateHoldController =>
    (hold ??= attachRateHold(
      root()!,
      {
        seconds: untrack(() => props.seconds),
        onExpire: () => props.onExpire?.(),
        onTick: (next) => left.set(next),
        onStateChange(next) {
          state.set(next);
          if (next === "held") props.onRenewed();
        },
      },
      ring(),
    ));
  clientEffect(() => void attach(), { when: "visible" });
  onCleanup(() => hold?.destroy());
  return (
    <span ref={root} class={SLOTS.hold()} data-slot="currency-swap-hold" data-state={state()}>
      <svg aria-hidden="true" class={SLOTS.ring()} viewBox="0 0 28 28">
        <circle cx="14" cy="14" r="12" />
        <circle ref={ring} cx="14" cy="14" r="12" />
      </svg>
      {state() === "failed" ? (
        <button type="button" class={SLOTS.retry()} data-slot="currency-swap-retry" onClick={() => attach().renew()}>
          {props.words("failed")}
        </button>
      ) : (
        <span class={SLOTS.time()}>{state() === "loading" ? props.words("loading") : props.words("held")(left())}</span>
      )}
      <span class={SLOTS.hidden()} role="status">
        {state() === "failed" ? props.words("failed") : ""}
      </span>
    </span>
  );
};

const CurrencySwapRoot = (props: CurrencySwapRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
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
    "rate",
    "trend",
    "value",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const locale = (): string => local.locale ?? near;
  const words = <K extends keyof CurrencySwapLabels>(key: K): CurrencySwapLabels[K] => local.labels?.[key] ?? LABELS[key];
  const own = signal(untrack(() => local.defaultValue ?? { from: "EUR", to: "USD", amount: 10000 }));
  const value = (): CurrencySwapValue => {
    const given = local.value;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  /** What a press did, for somebody who does not see it. */
  const said = signal("");
  const nameOf = (currency: string): string => new Intl.DisplayNames(untrack(locale), { type: "currency" }).of(currency) ?? currency;
  const labelOf = (currency: string, role: "pay" | "get"): string => `${words(role)}, ${nameOf(currency)}`;

  let swap: CurrencySwapController | undefined;
  const attach = (): CurrencySwapController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (swap ??= attachCurrencySwap(element, {
        get locale() {
          return untrack(locale);
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get maxLength() {
          return untrack(() => local.maxLength);
        },
        rate: (from, to) => untrack(() => local.rate(from, to)),
        trend: local.trend && ((from, to) => untrack(() => local.trend!(from, to))),
        fieldLabel: labelOf,
        onChange(next, received) {
          untrack(() => {
            const last = value();
            if (last.from !== next.from || last.to !== next.to)
              said.set(
                `${words("pay")} ${formatMoney(next.amount, { currency: next.from, locale: locale() })}, ${words("get")} ${formatMoney(received, { currency: next.to, locale: locale() })}`,
              );
            const given = local.value;
            if (given === undefined) own.set(next);
            else if (typeof given === "function" && "set" in given) given.set(next);
          });
          local.onChange?.(next, received);
        },
      }));
    });
  clientEffect(
    () => {
      const next = value();
      attach()?.show(next);
    },
    { when: "interaction" },
  );
  /** The rate itself, or the language. */
  const frame = (): string => {
    const { from, to } = value();
    return [from, to, local.rate(from, to), locale()].join();
  };
  let shape = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (shape !== next) attach()?.refresh();
      shape = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => swap?.destroy());

  const first = untrack(() => {
    const { from, to, amount } = value();
    const rate = local.rate(from, to) || 0;
    const points = local.trend?.(from, to);
    const side = (currency: string, minor: number, role: "pay" | "get") => ({
      currency,
      role,
      symbol: currencySymbol({ currency, locale: locale() }),
      text: formatMoney(minor, { currency, locale: locale(), isPlain: true }),
      typed: amountText(minor, currency).replace(".", decimalSign(locale())),
    });
    return {
      sides: [side(from, amount, "pay"), side(to, convertMinor(amount, rate, from, to), "get")],
      rate: formatRate(rate, locale()),
      line: points && trendPoints(points, ...LINE),
    };
  });
  type Side = (typeof first.sides)[number];
  const renderSide = (side: Side): JSX.Element => (
    <div
      class={SLOTS.side()}
      data-currency-side={side.currency}
      data-role={side.role}
      data-slot="currency-swap-side"
      style={{ "--currency-swap-length": String(side.text.length) }}
    >
      <span aria-hidden="true" class={SLOTS.label()}>
        <span data-for="pay">{words("pay")}</span>
        <span data-for="get">{words("get")}</span>
      </span>
      <span aria-hidden="true" class={SLOTS.currency()}>
        <span class={SLOTS.coin()}>
          <span class={SLOTS.symbol()} data-currency-coin="">
            {side.symbol}
          </span>
        </span>
        <span class={SLOTS.code()} data-currency-code="">
          {side.currency}
        </span>
      </span>
      <span class={SLOTS.figure()} data-currency-figure="">
        <span aria-hidden="true" class={SLOTS.amount()} data-currency-text="" data-slot="currency-swap-amount">
          {side.text}
        </span>
        <input
          type="text"
          aria-label={labelOf(side.currency, side.role)}
          autoComplete="off"
          class={SLOTS.field()}
          data-currency-field=""
          data-slot="currency-swap-field"
          disabled={local.isDisabled}
          inputMode="decimal"
          value={side.typed}
          onBlur={(event) => attach()?.edit(event)}
          onFocus={(event) => attach()?.edit(event)}
          onInput={(event) => attach()?.edit(event)}
        />
      </span>
    </div>
  );
  return (
    <div
      {...rest}
      ref={root}
      class={currencySwapVariants().base({ class: local.class })}
      data-currency-swap=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-slot="currency-swap"
    >
      <div class={SLOTS.sides()} data-currency-sides="">
        {renderSide(first.sides[0]!)}
        <button
          type="button"
          aria-label={words("swap")}
          class={SLOTS.turn()}
          data-currency-turn=""
          data-slot="currency-swap-turn"
          disabled={local.isDisabled}
          onClick={(event) => attach()?.press(event)}
        >
          <Icon icon={ArrowDownUp} />
        </button>
        {renderSide(first.sides[1]!)}
      </div>
      <div class={SLOTS.rate()} data-slot="currency-swap-rate">
        <span class={SLOTS.words()}>
          <span class={SLOTS.quote()}>
            1{" "}
            <span class={SLOTS.unit()} data-currency-unit="from">
              {first.sides[0]!.currency}
            </span>{" "}
            ={" "}
            <span class={SLOTS.number()} data-currency-rate="">
              {first.rate}
            </span>{" "}
            <span class={SLOTS.unit()} data-currency-unit="to">
              {first.sides[1]!.currency}
            </span>
          </span>
          {local.holdFor ? <CurrencySwapHold seconds={local.holdFor} onExpire={local.onExpire} words={words} onRenewed={() => attach()?.refresh()} /> : null}
        </span>
        {first.line ? (
          <svg aria-hidden="true" class={SLOTS.line()} data-currency-line="" viewBox={`0 0 ${LINE.join(" ")}`}>
            <path d={trendPath(first.line)} />
            <circle cx={first.line.at(-1)?.[0]} cy={first.line.at(-1)?.[1]} r="3.5" />
          </svg>
        ) : null}
      </div>
      {local.currencies ? (
        <div aria-label={words("currencies")} class={SLOTS.picks()} role="group" onClick={(event) => attach()?.press(event)}>
          {local.currencies.map((currency) => (
            <button
              type="button"
              aria-label={nameOf(currency)}
              aria-pressed={currency === first.sides[1]!.currency ? "true" : "false"}
              class={SLOTS.pick()}
              data-currency-pick={currency}
              data-slot="currency-swap-pick"
              disabled={local.isDisabled}
            >
              {currency}
            </button>
          ))}
        </div>
      ) : null}
      <span class={SLOTS.hidden()} data-slot="currency-swap-status" role="status">
        {said()}
      </span>
    </div>
  );
};

export { CurrencySwapRoot };
export type { CurrencySwapLabels, CurrencySwapRootProps, CurrencySwapValue };
