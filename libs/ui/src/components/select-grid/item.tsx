import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { Check } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { SelectGridItemContext, useGrid } from "./context.ts";
import type { SelectGridItemState } from "./context.ts";
import { SLOTS } from "./slots.ts";
import { inside } from "../../utils/inside.ts";

/** Props of one item that can be selected. */
export interface SelectGridItemProps extends Omit<
  JSX.IntrinsicElements["button"],
  "class" | "children" | "id" | "disabled" | "type"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The key of this item in `selectedKeys`. */
  id: string;
  /**
   * A picture, with badges that have a position of their own. Its `alt` is the name of the item, or give one
   * in `aria-label`. A function draws the whole item, for example from `SelectGrid.Media` and
   * `SelectGrid.Check`.
   */
  children?: Content | ((state: SelectGridItemState) => Content);
  /** Keeps people from selecting and opening this item. */
  isDisabled?: boolean;
}

/** One square of the grid, a button that is pressed while it is selected. */
export const SelectGridItem = (props: SelectGridItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "id", "isDisabled", "onClick", "ref"]);
  const grid = useGrid("SelectGrid.Item");
  const state: SelectGridItemState = {
    isSelected: () => grid.state.isSelected(local.id),
    position: () => grid.positionOf(local.id),
    isDisabled: () => !!local.isDisabled || grid.isDisabled(),
  };
  /** Our parts, or those of the app. A function, as the parts in it read the context. */
  const content = (): Content =>
    typeof local.children === "function" && !isSlot(local.children) ? (
      renderChildren(local.children, state)
    ) : (
      <>
        <SelectGridMedia>{local.children as Content}</SelectGridMedia>
        <SelectGridCheck />
      </>
    );
  return (
    <button
      type="button"
      data-slot="select-grid-item"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.item, local.class)}
      data-select-item=""
      data-key={local.id}
      aria-pressed={state.isSelected() ? "true" : "false"}
      disabled={local.isDisabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) grid.click(event.currentTarget);
      }}
    >
      <Provider token={SelectGridItemContext} value={state}>
        {content()}
      </Provider>
    </button>
  );
};

/** Props of the frame around the picture. */
export interface SelectGridMediaProps extends Omit<JSX.IntrinsicElements["span"], "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The frame around the picture, which gets smaller while the item is selected. */
export const SelectGridMedia = (props: SelectGridMediaProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <span
      data-slot="select-grid-media"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.media, local.class)}
    >
      {local.children}
    </span>
  );
};

/** Props of the mark in the corner of an item. */
export interface SelectGridCheckProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /**
   * A mark of yours, or a function that gets the state of the item, to draw its number for example.
   * @default a check mark
   */
  children?: Content | ((state: SelectGridItemState) => Content);
}

/** The mark in the corner, seen while the item is selected. */
export const SelectGridCheck = (props: SelectGridCheckProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const state = inside(useContext(SelectGridItemContext), "SelectGrid.Check", "SelectGrid.Item");
  return (
    <span
      data-slot="select-grid-check"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.check, local.class)}
    >
      {local.children === undefined ? <Icon icon={Check} /> : renderChildren(local.children, state)}
    </span>
  );
};

/** Props of a line of text between the items. */
export interface SelectGridHeadingProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Level of the heading for screen readers, as in `h3`. @default 3 */
  level?: 2 | 3 | 4 | 5 | 6;
}

/** A line across all columns between the items, for a month or an album. */
export const SelectGridHeading = (props: SelectGridHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "level", "ref"]);
  return (
    <div
      data-slot="select-grid-heading"
      role="heading"
      aria-level={local.level ?? 3}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.heading, local.class)}
      data-select-heading=""
    >
      {local.children}
    </div>
  );
};
