// PriceTicker: a list of live prices. Digits that changed turn and light up, rows overtake each other.
// Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachPriceTicker` of `@rivetjs/cdk/price-ticker`; this file is markup and words. After it is attached the cdk writes
//   prices, lines and places; the order of the rows in the page follows when they have arrived.
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { decimalSign } from "@rivetjs/cdk/money";
import { attachPriceTicker, LINE, moveOf, priceLine, sortPrices } from "@rivetjs/cdk/price-ticker";
import type { PriceTickerController, TickerPrice, TickerSort } from "@rivetjs/cdk/price-ticker";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowUpRight, Pause, Play } from "lucide";

import { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { formatQuote } from "../../utils/quote.ts";

const SLOTS = priceTickerVariants();

interface PriceTickerItem extends TickerPrice {
  /** Below the name. */
  description?: string;
  /** Prices from before, oldest first: the small line begins with the last 24 of them. */
  history?: readonly number[];
}

interface PriceTickerLabels {
  /** Name of the list. */
  list: string;
  pause: string;
}

const LABELS: PriceTickerLabels = { list: "Prices", pause: "Pause" };

interface PriceTickerRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** Every item with its price now. Set them as often as prices come: a frame shows the newest ones. */
  items: readonly PriceTickerItem[];
  /** `"move"` begins with what rose most. @default "given" */
  sort?: TickerSort;
  /** Stops all of it. @default the button in the head decides */
  isPaused?: boolean;
  onPausedChange?: (isPaused: boolean) => void;
  /** Makes a button of every row. */
  onAction?: (id: string) => void;
  /** Milliseconds between two points of the small line. @default 1000 */
  every?: number;
  /** Digits after the decimal sign. @default 2 */
  digits?: number;
  /** ISO 4217 code of the prices. */
  currency?: string;
  /** Language of the numbers. @default the nearest I18nProvider */
  locale?: string;
  labels?: Partial<PriceTickerLabels>;
  /** What stands above the list, beside the pause button. */
  label?: Content;
  class?: string;
}

const PriceTickerRoot = (props: PriceTickerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "currency",
    "digits",
    "every",
    "isPaused",
    "items",
    "label",
    "labels",
    "locale",
    "onAction",
    "onPausedChange",
    "sort",
  ]);
  const near = useLocale().locale;
  const list = createRef<HTMLUListElement>();
  const words = (key: keyof PriceTickerLabels): string => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const price = (value: number): string => formatQuote(value, { locale: locale(), digits: local.digits, currency: local.currency });
  const change = (share: number): string =>
    cachedIntl(Intl.NumberFormat, locale(), {
      style: "percent",
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
      signDisplay: "exceptZero",
    }).format(share);
  const own = signal(false);
  const isPaused = (): boolean => local.isPaused ?? own();
  /** Rows as they stand in the page. */
  const order = signal<readonly string[]>(untrack(() => sortPrices(local.items, local.sort)));
  const rows = (): readonly PriceTickerItem[] => {
    const all = local.items;
    const known = order();
    const place = (id: string): number => {
      const i = known.indexOf(id);
      return i < 0 ? known.length : i;
    };
    return [...all].sort((a, b) => place(a.id) - place(b.id));
  };

  let ticker: PriceTickerController | undefined;
  const attach = (): PriceTickerController | undefined =>
    untrack(() => {
      const element = list();
      if (!element) return undefined;
      return (ticker ??= attachPriceTicker(element, {
        get items() {
          return untrack(() => local.items);
        },
        get sort() {
          return untrack(() => local.sort);
        },
        get every() {
          return untrack(() => local.every);
        },
        get isPaused() {
          return untrack(isPaused);
        },
        get decimal() {
          return untrack(() => decimalSign(locale()));
        },
        history: (id) => untrack(() => local.items.find((item) => item.id === id)?.history),
        format: (value) => untrack(() => price(value)),
        formatChange: (share) => untrack(() => change(share)),
        onOrder(ids) {
          // Moving a row in the page would take the focus away from it.
          if (!element.contains(element.ownerDocument.activeElement)) order.set([...ids]);
        },
      }));
    });
  // Prices are live, so this starts when the list can be seen, not with the first touch.
  clientEffect(
    () => {
      void [local.items, local.sort, local.digits, local.currency, locale(), isPaused()];
      attach()?.refresh();
    },
    { when: "visible" },
  );
  onCleanup(() => ticker?.destroy());

  const start = new Map(
    untrack(() =>
      rows().map((item, i) => {
        const prices = [...(item.history ?? [])];
        if (prices.at(-1) !== item.price) prices.push(item.price);
        const line = priceLine(prices);
        return [item.id, { place: `translateY(${i * 100}%)`, price: price(item.price), change: change(moveOf(item)), isDown: moveOf(item) < 0, ...line }];
      }),
    ),
  );
  return (
    <div {...rest} class={priceTickerVariants().base({ class: local.class })} data-slot="price-ticker">
      <div class={SLOTS.head()} data-slot="price-ticker-head">
        <span class={SLOTS.label()}>{local.label}</span>
        <button
          type="button"
          aria-label={words("pause")}
          aria-pressed={isPaused() ? "true" : "false"}
          class={SLOTS.pause()}
          data-slot="price-ticker-pause"
          onClick={() => {
            const next = !untrack(isPaused);
            own.set(next);
            local.onPausedChange?.(next);
          }}
        >
          <Icon icon={Pause} />
          <Icon icon={Play} />
        </button>
      </div>
      <ul
        ref={list}
        aria-label={words("list")}
        class={SLOTS.list()}
        data-price-ticker=""
        data-slot="price-ticker-list"
        style={{ "--price-ticker-count": String(local.items.length) }}
      >
        <For each={rows()} by={(item) => item.id}>
          {(item) => {
            const { id } = untrack(item);
            const first = start.get(id);
            return (
              <li
                class={SLOTS.row()}
                data-direction={first?.isDown ? "down" : "up"}
                data-price-row={id}
                data-slot="price-ticker-row"
                style={{ transform: first?.place }}
              >
                <span class={SLOTS.words()}>
                  {local.onAction ? (
                    <button type="button" class={SLOTS.name()} data-action="" onClick={() => local.onAction?.(id)}>
                      {item().name}
                    </button>
                  ) : (
                    <span class={SLOTS.name()}>{item().name}</span>
                  )}
                  <span class={SLOTS.description()}>{item().description}</span>
                </span>
                <span aria-hidden="true" class={SLOTS.line()} data-price-line="">
                  <svg class={SLOTS.drawing()} viewBox={`0 0 ${LINE.width} ${LINE.height}`}>
                    <path class={SLOTS.path()} d={first?.path} />
                  </svg>
                  <span class={SLOTS.dot()} data-price-dot="" style={{ transform: `translateY(${first?.y ?? LINE.height / 2}px)` }} />
                </span>
                <span class={SLOTS.numbers()}>
                  <span class={SLOTS.price()} data-price-value="">
                    {first?.price}
                  </span>
                  <span class={SLOTS.change()}>
                    <Icon icon={ArrowUpRight} />
                    <span data-price-change="">{first?.change}</span>
                  </span>
                </span>
              </li>
            );
          }}
        </For>
      </ul>
    </div>
  );
};

export { PriceTickerRoot };
export type { PriceTickerItem, PriceTickerLabels, PriceTickerRootProps };
