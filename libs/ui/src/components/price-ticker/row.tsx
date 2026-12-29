import { moveOf } from "@rivetjs/cdk/price-ticker";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { keptStyle } from "../../utils/kept-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { RowContext, useTicker } from "./context.ts";
import type { PriceTickerRowState, RowContextValue } from "./context.ts";
import type { PriceTickerItem } from "./root-props.ts";
import { PriceTickerRowLine, PriceTickerRowNumbers } from "./row-numbers.tsx";
import { PriceTickerRowWords } from "./row-words.tsx";

const SLOTS = priceTickerVariants();

/** Props of one row of the list. */
export interface PriceTickerRowProps extends ElementProps<"li"> {
  /** Which one it is, from the function child of `List`. */
  item: PriceTickerItem;
  /** Buttons and links of yours in it keep their own press. @default RowWords, RowLine and RowNumbers */
  children?: PartChildren<PriceTickerRowState>;
}

/** One item. All rows have one height, `--price-ticker-row`, and the list places them by `transform`: leave that one alone. */
export const PriceTickerRow = (props: PriceTickerRowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "item", "ref", "style"]);
  const { firstOf, shown, words } = useTicker("PriceTicker.Row");
  const { id } = untrack(() => local.item);
  const first = firstOf(untrack(() => local.item));
  /** The change that stands in the row now, as a share. */
  const share = (): number => {
    const [price, open] = shown(local.item);
    return moveOf({ price, open });
  };
  const context: RowContextValue = {
    id,
    first,
    item: () => local.item,
    price: () => words.price(shown(local.item)[0]),
    change: () => words.change(share()),
    isDown: () => share() < 0,
    defaultChildren: () => (
      <>
        <PriceTickerRowWords />
        <PriceTickerRowLine />
        <PriceTickerRowNumbers />
      </>
    ),
  };
  let element: HTMLLIElement | undefined;
  return (
    <li
      data-slot="price-ticker-row"
      {...rest}
      ref={(now) => {
        element = now;
        bindRef(now, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.row, local.class)}
      data-direction={context.isDown() ? "down" : "up"}
      data-price-row={id}
      style={{ ...styleOf(local.style), ...keptStyle(element, { transform: first.place }) }}
    >
      <Provider token={RowContext} value={context}>
        {local.children === undefined ? context.defaultChildren() : renderChildren(local.children, context)}
      </Provider>
    </li>
  );
};
