import { LINE } from "@rivetjs/cdk/price-ticker";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowUpRight } from "lucide";

import { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useRow } from "./context.ts";

const SLOTS = priceTickerVariants();

/** Props of the small line of the last prices. The ticker draws it, so it takes no children. */
export interface PriceTickerRowLineProps extends ElementProps<"span"> {}

/** The last prices as a small line, with a dot on the newest one. */
export const PriceTickerRowLine = (props: PriceTickerRowLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { first } = useRow("PriceTicker.RowLine");
  return (
    <span
      {...rest}
      ref={local.ref}
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-price-line=""
    >
      <svg class={SLOTS.drawing()} viewBox={`0 0 ${LINE.width} ${LINE.height}`}>
        <path class={SLOTS.path()} d={first.path} />
      </svg>
      <span class={SLOTS.dot()} data-price-dot="" style={{ transform: `translateY(${first.y}px)` }} />
    </span>
  );
};

/** Props of the numbers at the end of a row. */
export interface PriceTickerRowNumbersProps extends PartProps<"span"> {
  /** The numbers of the item. @default RowPrice and RowChange */
  children?: Content;
}

/** Holds the price of an item and its change. */
export const PriceTickerRowNumbers = (props: PriceTickerRowNumbersProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.numbers, local.class)}>
      {local.children ?? (
        <>
          <PriceTickerRowPrice />
          <PriceTickerRowChange />
        </>
      )}
    </span>
  );
};

/** Props of the price. Its digits turn, so it takes no children. For a text of yours read `price()` in the function child of `Row`. */
export interface PriceTickerRowPriceProps extends ElementProps<"span"> {}

/** The price of an item. Digits that changed turn and light up. */
export const PriceTickerRowPrice = (props: PriceTickerRowPriceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { first } = useRow("PriceTicker.RowPrice");
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.price, local.class)}
      data-price-value=""
    >
      {first.price}
    </span>
  );
};

/** What the function in `icon` of `RowChange` gets. */
export interface PriceTickerChangeState {
  /** Whether the price is lower than where it opened. */
  isDown: () => boolean;
}

/** Props of the change in percent. */
export interface PriceTickerRowChangeProps extends PartProps<"span"> {
  /** Before the number. `null`: nothing. @default an arrow that turns down when the price is lower */
  icon?: PartChildren<PriceTickerChangeState>;
}

/** How far the price is from where it opened, in percent. */
export const PriceTickerRowChange = (props: PriceTickerRowChangeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "icon", "ref"]);
  const { first, isDown } = useRow("PriceTicker.RowChange");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.change, local.class)}>
      {local.icon === undefined ? (
        <Icon data-turns="" icon={ArrowUpRight} />
      ) : (
        renderChildren(local.icon, { isDown })
      )}
      <span data-price-change="">{first.change}</span>
    </span>
  );
};
