import { untrack } from "@rivetjs/reactivity";
import { bindRef, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { keptStyle } from "../../utils/kept-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useCashflow } from "./context.ts";
import type { CashflowItem } from "./root-props.ts";

const SLOTS = cashflowLineVariants();

/** Props of the list of bills on the line. */
export interface CashflowLineItemsProps {
  /** One bill. Draw an `Item` for every one of them. @default Item */
  children?: (item: () => CashflowItem) => Content;
}

/** Every bill after today, each on its day. */
export const CashflowLineItems = (props: CashflowLineItemsProps): JSX.Element => {
  const { month } = useCashflow("CashflowLine.Items");
  return (
    <For each={month.items()} by={(item) => item.id}>
      {(item) => (props.children ? props.children(item) : <CashflowLineItem item={item()} />)}
    </For>
  );
};

/** What the function child of `Item` gets. */
export interface CashflowLineItemState {
  /** The id of the item, as the app gave it. */
  id: string;
  /** Where it is, also while it is in the hand. An ISO date. */
  date: () => string;
  /** The same day in the words of the language. */
  day: () => string;
  /** Whether this bill is in the hand right now. */
  isDragging: () => boolean;
  /** The coin as we draw it. */
  defaultChildren: () => Content;
}

/** Props of one bill on the line. */
export interface CashflowLineItemProps extends ElementProps<"span"> {
  /** The bill or payment it stands for. */
  item: CashflowItem;
  /** What stands on the day. Pictures and words only: it is one control. @default a Coin with the icon, or the first letter of the name */
  children?: PartChildren<CashflowLineItemState>;
  /** It was pressed and not dragged, or Enter was pressed on it. */
  onPress?: () => void;
}

/** A bill on its day: a slider that is dragged to another day, or a picture when it is fixed. */
export const CashflowLineItem = (props: CashflowLineItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "item",
    "onClick",
    "onKeyDown",
    "onPress",
    "ref",
    "style",
  ]);
  const { dateOfItem, first, isDisabled, month, reading, words } = useCashflow("CashflowLine.Item");
  const element = createRef<HTMLSpanElement>();
  const { id } = untrack(() => local.item);
  const place = first.placeOf(untrack(() => local.item));
  /** Whether people can put it on another day. */
  const isMovable = (): boolean => !local.item.isFixed;
  /** Where it is now: moved by the cdk, or as the app has it. */
  const date = (): string => dateOfItem(id) ?? local.item.date.slice(0, 10);
  /** Its name for screen readers. One that stays has no value, so its day is in the name. */
  const label = (): string => {
    const name = words.label("item")(local.item.name, words.money(local.item.amount));
    return isMovable() ? name : `${name}, ${words.dateText(date(), "long")}`;
  };
  /** Draws our own coin, with the icon of the app or a letter. */
  const coin = (): Content => (
    <CashflowLineCoin>{local.item.icon ?? [...local.item.name][0]}</CashflowLineCoin>
  );
  const state: CashflowLineItemState = {
    id,
    date,
    day: () => words.dateText(date(), "long"),
    isDragging: () => reading()?.id === id,
    defaultChildren: coin,
  };
  /** What it is for a screen reader: a value, something to press, or a picture. */
  const role = (): "slider" | "button" | "img" => {
    if (isMovable()) return "slider";
    return local.onPress ? "button" : "img";
  };
  /** Whether a press on it means anything to the app. */
  const canPress = (): boolean => !!local.onPress && !isDisabled();
  /** Presses it by Enter or space, as a button would be. */
  const pressByKey = (event: KeyboardEvent): void => {
    const isPressKey = event.key === "Enter" || event.key === " ";
    if (!appFirst(local.onKeyDown, event) || !isPressKey || !canPress()) return;
    event.preventDefault();
    local.onPress?.();
  };
  return (
    <span
      aria-label={label()}
      aria-valuemax={isMovable() ? month.axis().max : undefined}
      aria-valuemin={isMovable() ? month.axis().min : undefined}
      aria-valuenow={isMovable() ? place.day : undefined}
      aria-valuetext={isMovable() ? place.text : undefined}
      data-slot="cashflow-line-item"
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.item, local.class)}
      data-cashflow-item={id}
      data-income={local.item.amount > 0 ? "" : undefined}
      role={role()}
      style={{ ...styleOf(local.style), ...keptStyle(untrack(element), place.item) }}
      tabIndex={(isMovable() || local.onPress) && !isDisabled() ? 0 : undefined}
      onClick={(event) => {
        // The click after a drag does not arrive here.
        if (appFirst(local.onClick, event) && canPress()) local.onPress?.();
      }}
      onKeyDown={(event) => pressByKey(event)}
    >
      {local.children === undefined ? coin() : renderChildren(local.children, state)}
    </span>
  );
};

/** Props of the round piece of a bill. */
export interface CashflowLineCoinProps extends PartProps<"span"> {
  /** An icon of 18 px, or a letter. */
  children?: Content;
}

/** The round piece of a bill: grey, green for income, accent in the hand. */
export const CashflowLineCoin = (props: CashflowLineCoinProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <span aria-hidden="true" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.coin, local.class)}>
      {local.children}
    </span>
  );
};
