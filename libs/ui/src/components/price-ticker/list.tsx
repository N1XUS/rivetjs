import { untrack } from "@rivetjs/reactivity";
import { bindRef, For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useTicker } from "./context.ts";
import type { PriceTickerItem } from "./root-props.ts";
import { PriceTickerRow } from "./row.tsx";

const SLOTS = priceTickerVariants();

/** Props of the list with all rows. */
export interface PriceTickerListProps extends ElementProps<"ul"> {
  /** Draws one row for an item, a `Row`. @default Row */
  children?: (item: () => PriceTickerItem) => Content;
}

/** The list goes by id: a row of the server whose item is another object by now (a new price) would be made again, under a finger too. */
const itemOf = (rows: () => readonly PriceTickerItem[], id: string): (() => PriceTickerItem) => {
  let item: PriceTickerItem | undefined;
  return () => (item = rows().find((one) => one.id === id) ?? item)!;
};

/** All rows, placed one below the other. Its height follows from their number. */
export const PriceTickerList = (props: PriceTickerListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { count, rows, setList, words } = useTicker("PriceTicker.List");
  return (
    <ul
      aria-label={words.label("list")}
      data-slot="price-ticker-list"
      {...rest}
      ref={(element) => {
        setList(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.list, local.class)}
      data-price-ticker=""
      style={{ "--price-ticker-count": String(count()), ...styleOf(local.style) }}
    >
      <For each={rows().map(({ id }) => id)} by={(id) => id}>
        {(id) => {
          const item = itemOf(rows, untrack(id));
          return local.children ? local.children(item) : <PriceTickerRow item={item()} />;
        }}
      </For>
    </ul>
  );
};
