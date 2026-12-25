// PriceRange: a price filter that shows how many products there are at each price. Spec: docs/design/specs/2026-12-24-shop-components-design.md.
// - Behaviour is `attachPriceRange` of `@rivetjs/cdk/price-range`; this file is markup, words, formats and who holds the range.
// - The graph is SVG twice, grey and in colour, cut at the handles. The server draws it, so nothing runs before the first touch or key.
// - Prices are whole numbers of the smallest unit (cents). Handles hold native range inputs for names, keys and screen readers.
// - After the first touch the cdk writes the fields, the words and the picture; they are rendered from the first value only.
import { Button } from "@rivetjs/cdk/button";
import { useLocale } from "@rivetjs/cdk/i18n";
import { currencySymbol, formatMoney } from "@rivetjs/cdk/money";
import {
  attachPriceRange,
  countInRange,
  dotPaths,
  endsOf,
  formOf,
  graphPaths,
  priceFieldDigits,
  priceFieldText,
  priceShelf,
  PRICE_FORMS,
} from "@rivetjs/cdk/price-range";
import type { PriceForm, PriceRangeController, PriceRangeValue, PriceScale, PriceShelf } from "@rivetjs/cdk/price-range";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { computed, createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = priceRangeVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

interface PriceRangeLabels {
  /** Names of the lower field and the lower handle, and of the upper ones. */
  from: string;
  to: string;
  /** The button that opens both ends. */
  any: string;
  /** The upper field without an upper limit. `max` is formatted: "200+". */
  open: (max: string) => string;
  /** On the button, and said after a change. */
  show: (count: number) => string;
  /** The same when there is no product in the range. A press on the button then opens the range as far as the nearest one. */
  empty: string;
  /** What a screen reader hears on a handle without a limit. */
  noLowerLimit: string;
  noUpperLimit: string;
}

const LABELS: PriceRangeLabels = {
  from: "Lowest price",
  to: "Highest price",
  any: "Any price",
  open: (max) => `${max}+`,
  show: (count) => (count === 1 ? "Show 1 product" : `Show ${count} products`),
  empty: "Nothing here. Show the nearest",
  noLowerLimit: "No lower limit",
  noUpperLimit: "No upper limit",
};

interface PriceRangeContextValue {
  attach?: () => PriceRangeController | undefined;
  words?: <K extends keyof PriceRangeLabels>(key: K) => PriceRangeLabels[K];
  money?: () => { currency: string; locale: string };
  scale?: () => PriceScale;
  shelf?: () => PriceShelf;
  /** The range the server rendered. */
  first?: PriceRangeValue;
  form?: () => PriceForm;
  count?: () => number;
  isDisabled?: () => boolean | undefined;
}

const PriceRangeContext = createContext<PriceRangeContextValue>({});
const usePriceRange = (): Required<PriceRangeContextValue> => useContext(PriceRangeContext) as Required<PriceRangeContextValue>;

/* -------------------------------------------------------------------------------------------------
 * PriceRange Root
 * -----------------------------------------------------------------------------------------------*/
interface PriceRangeRootProps extends Omit<DivProps, "onChange"> {
  /** The price of every product in the smallest unit (`1800` for €18), in any order. */
  values?: readonly number[];
  /** Instead of `values`: how many products there are in each part of the scale, all parts equally wide. For shops with thousands of products. */
  counts?: readonly number[];
  /** Left end of the scale, in the smallest unit. @default 0 */
  min?: number;
  /** Right end of the scale. What costs more stands in the last column. */
  max: number;
  /** A dragged price rests on these. A typed one holds as it is. @default the smallest round amount that makes 40 steps or fewer */
  step?: number;
  /** `[from, to]` in the smallest unit, `null` for no limit; an accessor or a two-way Signal. */
  value?: PriceRangeValue | Signal<PriceRangeValue> | (() => PriceRangeValue);
  /** @default [null, null] */
  defaultValue?: PriceRangeValue;
  /** With every step a handle passes. */
  onChange?: (value: PriceRangeValue) => void;
  /** The finger has let go or a price was typed: the moment to load products. */
  onChangeEnd?: (value: PriceRangeValue) => void;
  /**
   * How the products are drawn. As `"dots"` each one is a product; with more than 24 in a column they are drawn as bars.
   *
   * @default "hills"
   */
  form?: PriceForm;
  /** How many products there are, when your app knows better than the prices: other filters, an answer of the server. */
  count?: number;
  /** ISO 4217 code. @default "USD" */
  currency?: string;
  /** Language of the prices. @default the nearest I18nProvider */
  locale?: string;
  /** Names in a form. The form gets the smallest unit, and nothing for an open end. */
  fromName?: string;
  toName?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<PriceRangeLabels>;
  /** @default the fields and the graph */
  children?: Content;
}

/** 1, 2 or 5 with zeros: the smallest that needs 40 steps or fewer. */
const usualStep = (span: number): number => {
  const least = Math.max(1, span / 40);
  const ten = 10 ** Math.floor(Math.log10(least));
  return ten * ([1, 2, 5, 10].find((part) => part * ten >= least - 1e-9) ?? 10);
};

const PriceRangeRoot = (props: PriceRangeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "count",
    "counts",
    "currency",
    "defaultValue",
    "form",
    "fromName",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "max",
    "min",
    "onChange",
    "onChangeEnd",
    "step",
    "style",
    "toName",
    "value",
    "values",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const own = signal<PriceRangeValue>(untrack(() => local.defaultValue ?? [null, null]));
  const value = (): PriceRangeValue => {
    const given = local.value;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  const money = () => ({ currency: local.currency ?? "USD", locale: local.locale ?? near });
  const words = <K extends keyof PriceRangeLabels>(key: K): PriceRangeLabels[K] => local.labels?.[key] ?? LABELS[key];
  const scale = (): PriceScale => {
    const min = local.min ?? 0;
    return { min, max: local.max, step: local.step ?? usualStep(local.max - min) };
  };
  const shelf = computed((): PriceShelf => priceShelf({ values: local.values, counts: local.counts, ...scale() }));
  const count = (): number => local.count ?? countInRange(shelf(), value());

  let range: PriceRangeController | undefined;
  const attach = (): PriceRangeController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (range ??= attachPriceRange(element, {
        get values() {
          return untrack(() => local.values);
        },
        get counts() {
          return untrack(() => local.counts);
        },
        get min() {
          return untrack(scale).min;
        },
        get max() {
          return untrack(scale).max;
        },
        get step() {
          return untrack(scale).step;
        },
        get value() {
          return untrack(value);
        },
        get form() {
          return untrack(() => local.form);
        },
        get count() {
          return untrack(() => local.count);
        },
        get currency() {
          return untrack(money).currency;
        },
        get locale() {
          return untrack(money).locale;
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        openText: (max) => untrack(() => words("open")(max)),
        showText: (products) => untrack(() => words("show")(products)),
        get emptyText() {
          return untrack(() => words("empty"));
        },
        valueText: (end, price) => untrack(() => price ?? words(end === "from" ? "noLowerLimit" : "noUpperLimit")),
        onChange(next) {
          const given = untrack(() => local.value);
          if (given === undefined) own.set(next);
          else if (typeof given === "function" && "set" in given) given.set(next);
          local.onChange?.(next);
        },
        onChangeEnd(next) {
          local.onChangeEnd?.(next);
          // Whoever holds the range may have refused it.
          range?.show(untrack(value));
        },
      }));
    });
  /** Everything besides the range that is drawn or said. */
  const frame = (): unknown[] => {
    const { min, max, step } = scale();
    const { currency, locale } = money();
    return [local.values, local.counts, min, max, step, currency, locale, local.form, local.count, local.isDisabled, words("empty"), words("show")(2)];
  };
  let known = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (next.some((part, i) => part !== known[i])) attach()?.refresh();
      known = next;
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      const next = value();
      attach()?.show(next);
    },
    { when: "interaction" },
  );
  onCleanup(() => range?.destroy());

  const first = untrack(() => {
    const at = value();
    const { min, max } = scale();
    const [from, to] = endsOf(at, scale());
    const share = (price: number): string => String(+((price - min) / (max - min)).toFixed(5));
    return { value: at, from: share(from), to: share(to), isFull: from <= min && to >= max, isEmpty: !count() };
  });
  const hidden = (end: 0 | 1): string => String(first.value[end] ?? "");
  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-empty={first.isEmpty ? "" : undefined}
      data-full={first.isFull ? "" : undefined}
      data-pieces={untrack(() => formOf(shelf(), local.form ?? "hills")) === "dots" ? "" : undefined}
      data-price-range=""
      data-slot="price-range"
      style={{ ...keptStyle(root(), { "--price-from": first.from, "--price-to": first.to }), ...((local.style as object | undefined) ?? {}) }}
      onFocusIn={(event) => attach()?.handle(event)}
      onFocusOut={(event) => range?.handle(event)}
      onInput={(event) => attach()?.handle(event)}
      onKeyDown={(event) => attach()?.handle(event)}
    >
      <Provider
        token={PriceRangeContext}
        value={{
          attach,
          words,
          money,
          scale,
          shelf,
          first: first.value,
          form: () => local.form ?? "hills",
          count,
          isDisabled: () => local.isDisabled,
        }}
      >
        {local.children ?? (
          <>
            <PriceRangeFields />
            <PriceRangeGraph />
          </>
        )}
      </Provider>
      {local.fromName ? <input type="hidden" data-price-value="from" name={local.fromName} value={hidden(0)} /> : null}
      {local.toName ? <input type="hidden" data-price-value="to" name={local.toName} value={hidden(1)} /> : null}
      <div role="status" class={SLOTS.status()} data-price-status="" data-slot="price-range-status" />
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * PriceRange Fields
 * -----------------------------------------------------------------------------------------------*/
interface PriceRangeFieldsProps extends DivProps {
  /** After the two fields, in place of the button that opens both ends. */
  children?: Content;
}

/** Does the symbol stand before the number? `€40`, `40 €`. */
const isSymbolFirst = (format: { currency: string; locale: string }): boolean =>
  cachedIntl(Intl.NumberFormat, format.locale, { style: "currency", currency: format.currency, currencyDisplay: "narrowSymbol" })
    .formatToParts(1)
    .findIndex((part) => part.type === "currency") <
  cachedIntl(Intl.NumberFormat, format.locale, { style: "currency", currency: format.currency, currencyDisplay: "narrowSymbol" })
    .formatToParts(1)
    .findIndex((part) => part.type === "integer");

const PriceRangeFields = (props: PriceRangeFieldsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { attach, words, money, scale, first, isDisabled } = usePriceRange();
  const format = (): Parameters<typeof priceFieldText>[2] => ({ ...money(), max: scale().max, openText: words("open") });
  const texts = untrack(() => endsOf(first, scale()).map((price, i) => priceFieldText(i ? "to" : "from", price, format())));
  /** Room for the longest price, so the fields stand still while the numbers change. */
  const room = (): number =>
    Math.max(priceFieldText("to", scale().max, format()).length, formatMoney(scale().max, { ...money(), isPlain: true, trimZeros: true }).length);
  const field = (end: "from" | "to"): JSX.Element => (
    <label class={SLOTS.field()} data-side={isSymbolFirst(money()) ? "start" : "end"} data-slot="price-range-field">
      <span aria-hidden="true" class={SLOTS.symbol()}>
        {currencySymbol(money())}
      </span>
      <input
        type="text"
        aria-label={words(end)}
        autoComplete="off"
        class={SLOTS.input()}
        data-price-field={end}
        data-rk="Enter Escape ArrowUp ArrowDown"
        data-slot="price-range-input"
        disabled={isDisabled()}
        enterKeyHint="done"
        inputMode={priceFieldDigits({ step: scale().step, currency: money().currency }) ? "decimal" : "numeric"}
        value={texts[end === "from" ? 0 : 1]}
      />
    </label>
  );
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.fields, local.class)} data-slot="price-range-fields" style={{ "--price-range-room": String(room()) }}>
      <div class={SLOTS.pair()}>
        {field("from")}
        <span aria-hidden="true" class={SLOTS.dash()} />
        {field("to")}
      </div>
      {local.children ?? (
        <Button
          class={SLOTS.clear()}
          data-price-clear=""
          data-slot="price-range-clear"
          isDisabled={isDisabled()}
          inert={untrack(() => first[0] === null && first[1] === null)}
          onPress={() => attach()?.clear()}
        >
          {words("any")}
        </Button>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * PriceRange Graph
 * -----------------------------------------------------------------------------------------------*/
interface PriceRangeGraphProps extends Omit<DivProps, "children"> {}

const PriceRangeGraph = (props: PriceRangeGraphProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const { attach, words, money, scale, shelf, first, form, isDisabled } = usePriceRange();
  // From here on the cdk writes the paths. The server draws them at rest.
  const drawn = untrack(() => {
    const at = PRICE_FORMS.indexOf(formOf(shelf(), form()));
    return { paths: at < 2 ? graphPaths(shelf(), at) : undefined, dots: at < 2 ? undefined : dotPaths(shelf(), first) };
  });
  const paths = (): Content => (
    <>
      <path data-price-area="" d={drawn.paths?.area ?? ""} style={{ opacity: String(drawn.paths?.areaOpacity ?? 0) }} />
      <path data-price-solid="" d={drawn.paths?.solid ?? ""} style={{ opacity: String(drawn.paths?.solidOpacity ?? 0) }} />
      <path data-price-line="" d={drawn.paths?.line ?? ""} style={{ opacity: String(drawn.paths?.lineOpacity ?? 0) }} />
    </>
  );
  const handle = (end: "from" | "to"): JSX.Element => {
    const price = untrack(() => first[end === "from" ? 0 : 1]);
    const text = untrack(() =>
      price === null ? words(end === "from" ? "noLowerLimit" : "noUpperLimit") : formatMoney(price, { ...money(), trimZeros: true }),
    );
    return (
      <div class={SLOTS.handle()} data-price-handle={end} data-slot="price-range-handle">
        <input
          type="range"
          dir="ltr"
          aria-label={words(end)}
          aria-valuetext={text}
          class={SLOTS.slider()}
          data-rk="ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End"
          data-slot="price-range-slider"
          disabled={isDisabled()}
          min={scale().min}
          max={scale().max}
          step={1}
          value={untrack(() => endsOf(first, scale())[end === "from" ? 0 : 1])}
        />
      </div>
    );
  };
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.graph, local.class)}
      data-price-graph=""
      data-slot="price-range-graph"
      style={{ "--price-columns": String(shelf().counts.length), "--price-most": String(shelf().most), ...((local.style as object | undefined) ?? {}) }}
      onPointerDown={(event) => attach()?.press(event)}
    >
      <div aria-hidden="true" class={SLOTS.plot()} data-price-plot="">
        <svg class={SLOTS.layer()} data-price-base="" preserveAspectRatio="none" viewBox="0 0 1000 1000">
          {paths()}
        </svg>
        <svg class={SLOTS.layer()} data-price-lit="" preserveAspectRatio="none" viewBox="0 0 1000 1000">
          {paths()}
        </svg>
        <svg class={SLOTS.dots()} data-price-dots="" preserveAspectRatio="none" viewBox={`0 0 ${shelf().counts.length} ${shelf().most}`}>
          <path data-price-out="" d={drawn.dots?.[0] ?? ""} />
          <path data-price-in="" d={drawn.dots?.[1] ?? ""} />
        </svg>
      </div>
      <div aria-hidden="true" class={SLOTS.rail()} />
      <div aria-hidden="true" class={SLOTS.fill()} data-price-fill="" />
      {handle("from")}
      {handle("to")}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * PriceRange Action
 * -----------------------------------------------------------------------------------------------*/
interface PriceRangeActionProps extends Omit<ButtonRootProps, "class" | "children"> {
  class?: string;
}

const PriceRangeAction = (props: PriceRangeActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "onPress"]);
  const { attach, words, count } = usePriceRange();
  const text = untrack(() => (count() ? words("show")(count()) : words("empty")));
  return (
    <ButtonRoot
      fullWidth
      size="lg"
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      data-slot="price-range-action"
      onPress={(event) => {
        const range = attach();
        if (range && !range.count) range.nearest();
        else local.onPress?.(event);
      }}
    >
      <span data-price-show="">{text}</span>
    </ButtonRoot>
  );
};

export { PriceRangeRoot, PriceRangeFields, PriceRangeGraph, PriceRangeAction };
export type { PriceForm, PriceRangeActionProps, PriceRangeFieldsProps, PriceRangeGraphProps, PriceRangeLabels, PriceRangeRootProps, PriceRangeValue };
