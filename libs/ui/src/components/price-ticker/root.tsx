import { useLocale } from "@rivetjs/cdk/i18n";
import { sortPrices } from "@rivetjs/cdk/price-ticker";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { createBehavior, pricesOf } from "./behavior.ts";
import type { ShownPrice } from "./behavior.ts";
import { TickerContext } from "./context.ts";
import type { TickerContextValue } from "./context.ts";
import { drawFirstRows } from "./first-row.ts";
import { PriceTickerHead } from "./head.tsx";
import { PriceTickerList } from "./list.tsx";
import { OWN_PROPS } from "./root-props.ts";
import type { PriceTickerItem, PriceTickerRootProps } from "./root-props.ts";
import { createWords } from "./words.ts";

const SLOTS = priceTickerVariants();

/** A list of live prices. Digits that changed turn and light up, rows overtake each other. */
export const PriceTickerRoot = (props: PriceTickerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const nearestLocale = useLocale().locale;
  const words = createWords(local, nearestLocale);

  const own = signal(untrack(() => local.defaultPaused ?? false));
  /** Whether the prices are stopped: the app says so, or else the button. */
  const isPaused = (): boolean => {
    const given = local.isPaused;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  /** Stops the prices or lets them go on. A signal of the app is written too. */
  const setPaused = (next: boolean): void => {
    if (untrack(isPaused) === next) return;
    untrack(() => {
      const given = local.isPaused;
      if (given === undefined) own.set(next);
      else if (typeof given === "function" && "set" in given) given.set(next);
    });
    local.onPausedChange?.(next);
  };
  /** Rows as they stand in the page, and as they are seen: a row with the focus in it is not moved in the page. */
  const order = signal<readonly string[]>(untrack(() => sortPrices(local.items, local.sort)));
  const seen = signal<readonly string[]>(untrack(order));
  const shown = signal<Readonly<Record<string, ShownPrice>>>(untrack(() => pricesOf(local.items)));
  /** The items in the order of the page. One it does not have yet comes last. */
  const rows = (): readonly PriceTickerItem[] => {
    const all = local.items;
    const known = order();
    /** Finds the place of an id in the page. */
    const place = (id: string): number => {
      const i = known.indexOf(id);
      return i < 0 ? known.length : i;
    };
    return [...all].sort((a, b) => place(a.id) - place(b.id));
  };

  const { destroy, setList, update } = createBehavior(local, { words, isPaused, order, seen, shown });
  // Prices are live, so this starts when the list can be seen, not with the first touch.
  clientEffect(() => update(), { when: "visible" });
  onCleanup(destroy);

  const context: TickerContextValue = {
    order: seen,
    isPaused,
    setPaused,
    words,
    label: () => local.label,
    rows,
    count: () => local.items.length,
    shown: (item) => shown()[item.id] ?? [item.price, item.open],
    firstOf: drawFirstRows(rows, words),
    onAction: () => local.onAction,
    setList,
  };
  return (
    <div
      data-slot="price-ticker"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.base, local.class)}
    >
      <Provider token={TickerContext} value={context}>
        {local.children ?? (
          <>
            <PriceTickerHead />
            <PriceTickerList />
          </>
        )}
      </Provider>
    </div>
  );
};
