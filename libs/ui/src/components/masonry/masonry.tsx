import {
  Bento as CdkBento,
  Masonry as CdkMasonry,
  type BentoProps as CdkBentoProps,
  type MasonryItemState,
  type MasonryProps as CdkMasonryProps,
} from "@rivetjs/cdk/masonry";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { bentoVariants, masonryVariants } from "../../../styles/src/components/masonry/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const masonrySlots = masonryVariants();
const bentoSlots = bentoVariants();

/** A class for all items, or a function that gives each item one from its state. */
type ItemClass = string | ((state: MasonryItemState) => string | undefined) | undefined;

/** Gives the class of a part, joined with one of the app. */
type SlotFn = (options?: {
  /** The class of the app, which wins over ours. */
  class?: string | undefined;
}) => string;

// @rivet-class-join itemClassOf(1)
/** The class of an item, ours and the app's together. A function of the app is asked for every item. */
function itemClassOf(slot: SlotFn, user: ItemClass): ItemClass {
  if (typeof user !== "function") return composeSlotClassName(slot, user);
  const compose = {
    /** The class of one item, from its state. */
    fn: (state: MasonryItemState) => slot({ class: user(state) }),
  };
  return compose.fn;
}

const CLASS_KEYS = ["class", "gridClass", "itemClass", "loaderClass", "emptyClass"] as const;

/** Props of the columns, those of the cdk `Masonry`: the items, how many columns, and the space between. */
type MasonryProps<T> = CdkMasonryProps<T>;

/**
 * Items of different heights in columns of the same width, or in rows that fill the width. The child draws
 * one item.
 */
function Masonry<T>(props: MasonryProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, CLASS_KEYS);
  return (
    <CdkMasonry
      data-slot="masonry"
      {...(rest as CdkMasonryProps<T>)}
      class={composeSlotClassName(masonrySlots.base, local.class)}
      gridClass={composeSlotClassName(masonrySlots.grid, local.gridClass)}
      itemClass={itemClassOf(masonrySlots.item, local.itemClass)}
      loaderClass={composeSlotClassName(masonrySlots.loader, local.loaderClass)}
      emptyClass={composeSlotClassName(masonrySlots.empty, local.emptyClass)}
    />
  );
}

/** Props of the grid of tiles, those of the cdk `Bento`: the items and how many cells each one takes. */
type BentoProps<T> = CdkBentoProps<T>;

/**
 * Tiles of different sizes in one grid, each over as many columns and rows as you say. The child draws one
 * tile.
 */
function Bento<T>(props: BentoProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, CLASS_KEYS);
  return (
    <CdkBento
      data-slot="bento"
      {...(rest as CdkBentoProps<T>)}
      class={composeSlotClassName(bentoSlots.base, local.class)}
      gridClass={composeSlotClassName(bentoSlots.grid, local.gridClass)}
      itemClass={itemClassOf(bentoSlots.item, local.itemClass)}
      loaderClass={composeSlotClassName(bentoSlots.loader, local.loaderClass)}
      emptyClass={composeSlotClassName(bentoSlots.empty, local.emptyClass)}
    />
  );
}

export { Masonry, Bento };
export type { MasonryProps, BentoProps };
