import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useRow, useTicker } from "./context.ts";

const SLOTS = priceTickerVariants();

/** Props of the words at the start of a row. */
export interface PriceTickerRowWordsProps extends PartProps<"span"> {
  /** What says which item it is. @default RowName and RowDescription */
  children?: Content;
}

/** Holds the name of an item and the words below it. */
export const PriceTickerRowWords = (props: PriceTickerRowWordsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.words, local.class)}>
      {local.children ?? (
        <>
          <PriceTickerRowName />
          <PriceTickerRowDescription />
        </>
      )}
    </span>
  );
};

/** Props of the name of an item. */
export interface PriceTickerRowNameProps extends PartProps<"span"> {
  /** What the item is called. @default the name */
  children?: Content;
}

/** A link when the item has `href`, a button with `onAction`, and then the whole row is its area. Else it is text. */
export const PriceTickerRowName = (props: PriceTickerRowNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { onAction } = useTicker("PriceTicker.RowName");
  const { id, item } = useRow("PriceTicker.RowName");
  const isLink = untrack(() => item().href !== undefined);
  const isButton = !isLink && untrack(() => !!onAction());
  if (isLink)
    return (
      <a
        {...(rest as object)}
        class={composeSlotClassName(SLOTS.name, local.class)}
        data-action=""
        href={item().href}
        onClick={(event) => void appFirst(local.onClick, event)}
      >
        {local.children ?? item().name}
      </a>
    );
  if (isButton)
    return (
      <button
        type="button"
        {...(rest as object)}
        class={composeSlotClassName(SLOTS.name, local.class)}
        data-action=""
        onClick={(event) => {
          if (appFirst(local.onClick, event)) onAction()?.(id);
        }}
      >
        {local.children ?? item().name}
      </button>
    );
  return (
    <span {...(rest as object)} class={composeSlotClassName(SLOTS.name, local.class)}>
      {local.children ?? item().name}
    </span>
  );
};

/** Props of the words below the name. */
export interface PriceTickerRowDescriptionProps extends PartProps<"span"> {
  /** What is said about the item. @default the description */
  children?: Content;
}

/** The smaller words below the name of an item. */
export const PriceTickerRowDescription = (props: PriceTickerRowDescriptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { item } = useRow("PriceTicker.RowDescription");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.description, local.class)}>
      {local.children ?? item().description}
    </span>
  );
};
