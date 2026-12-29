import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ItemCardGroupVariants } from "../../../styles/src/components/item-card-group/index.ts";
import { itemCardGroupVariants } from "../../../styles/src/components/item-card-group/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { DEV } from "#dev";

const SLOTS = itemCardGroupVariants();

/** Props of the group, which places the cards and gives them a shared ground. */
interface ItemCardGroupStaticProps
  extends Omit<JSX.IntrinsicElements["div"], "class">, ItemCardGroupVariants {
  /** How many cards stand side by side with `layout="grid"`. On a phone it is always one. @default 2 */
  columns?: 2 | 3 | 4;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the group. For cards that can be selected take `ItemCardGroupCollection`. */
type ItemCardGroupRootProps = ItemCardGroupStaticProps;

/**
 * Holds several `ItemCard`s together: as rows on one surface with lines between them, or as a grid of cards.
 */
const ItemCardGroupRoot = (props: ItemCardGroupRootProps): JSX.Element => {
  if (
    DEV &&
    ["selectionMode", "selectedKeys", "onSelectionChange", "onAction", "items", "renderEmptyState"].some(
      (key) => key in props,
    )
  )
    console.warn(
      "[rivet:ui] ItemCardGroup is markup only: use ItemCardGroupCollection for selection, onAction or items.",
    );
  const [local, rest] = splitLive(props, ["children", "class", "style", "layout", "variant", "columns"]);
  return (
    <div
      role="group"
      class={itemCardGroupVariants({ layout: local.layout, variant: local.variant }).base({
        class: local.class,
      })}
      data-slot="item-card-group"
      data-layout={local.layout ?? "list"}
      style={{
        ...styleOf(local.style),
        "--item-card-group-columns": local.columns === undefined ? undefined : String(local.columns),
      }}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of the block above the cards. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props of the title, which is drawn as an `h3`. */
type HeadingProps = Omit<JSX.IntrinsicElements["h3"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props of the text below the title, which is drawn as a `p`. */
type ParagraphProps = Omit<JSX.IntrinsicElements["p"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The block above the cards, which holds title and description. */
const ItemCardGroupHeader = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div class={composeSlotClassName(SLOTS.header, local.class)} data-slot="item-card-group-header" {...rest}>
      {local.children}
    </div>
  );
};

/** The title of the group. Give it an `id` and point `aria-labelledby` of the group to it. */
const ItemCardGroupTitle = (props: HeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <h3 class={composeSlotClassName(SLOTS.title, local.class)} data-slot="item-card-group-title" {...rest}>
      {local.children}
    </h3>
  );
};

/** The quieter text below the title of the group. */
const ItemCardGroupDescription = (props: ParagraphProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <p
      class={composeSlotClassName(SLOTS.description, local.class)}
      data-slot="item-card-group-description"
      {...rest}
    >
      {local.children}
    </p>
  );
};

export { ItemCardGroupRoot, ItemCardGroupHeader, ItemCardGroupTitle, ItemCardGroupDescription };
export type {
  ItemCardGroupRootProps,
  ItemCardGroupStaticProps,
  DivProps as ItemCardGroupHeaderProps,
  HeadingProps as ItemCardGroupTitleProps,
  ParagraphProps as ItemCardGroupDescriptionProps,
};
