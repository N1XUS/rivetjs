import { untrack, useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../../utils/part-props.ts";
import { styleOf } from "../../../utils/given-style.ts";
import type { Drawn } from "../context.ts";
import { SLOTS } from "../slots.ts";
import { ShelfContext, useShelves } from "./context.ts";
import type { TvRemoteItemState, TvShelf, TvShelfItem } from "./context.ts";
import { inside } from "../../../utils/inside.ts";

/** Props of `TvRemote.Rows`, which has no element of its own. */
export interface TvRemoteRowsProps<T extends TvShelfItem = TvShelfItem> {
  /** Draws one of the rows. @default a Shelf */
  children?: (row: () => TvShelf<T>) => Content;
}

/** Draws all rows, one after the other. */
export function TvRemoteRows<T extends TvShelfItem = TvShelfItem>(props: TvRemoteRowsProps<T>): Content {
  const { shelves } = useShelves("TvRemote.Rows");
  const draw = untrack(() => props.children) as TvRemoteRowsProps["children"];
  return (
    <For each={shelves.rows()} by={(row) => row.id ?? row.title}>
      {(row) => (draw ? (draw(row) as never) : <TvRemoteShelf row={row()} />)}
    </For>
  );
}

/** Props of `TvRemote.Shelf`: one row, and how its pictures are drawn. */
export interface TvRemoteShelfProps<T extends TvShelfItem = TvShelfItem> extends ElementProps<"div"> {
  /** The row that is drawn, with its title. */
  row: TvShelf<T>;
  /** Draws one picture of the row. @default an Item */
  children?: (item: () => T) => Content;
}

/** One row with its title. It is a picture of the screen: nothing on it can be pressed, and a screen reader hears the focused title. */
export function TvRemoteShelf<T extends TvShelfItem = TvShelfItem>(
  props: TvRemoteShelfProps<T>,
): JSX.Element {
  const [local, rest] = splitLive(props, ["children", "class", "row"]);
  const { place, shelves } = useShelves("TvRemote.Shelf");
  /** The picture of this row that has the focus, -1 when it is in another row. */
  const column = (): number => (shelves.rows()[place().row] === local.row ? place().column : -1);
  const draw = untrack(() => local.children);
  const first = Math.max(0, untrack(column));
  return (
    <div
      aria-hidden="true"
      data-slot="tv-remote-shelf"
      {...rest}
      class={composeSlotClassName(SLOTS.shelf, local.class)}
    >
      <span class={SLOTS.shelfTitle()} dir="auto">
        {local.row.title}
      </span>
      <div
        class={SLOTS.row()}
        data-tv-row=""
        style={{ "--tv-remote-count": String(local.row.items.length), "--tv-remote-at": String(first) }}
      >
        <Provider token={ShelfContext} value={column}>
          <For each={local.row.items} by={(item) => item.id}>
            {(item) => (draw ? (draw(item) as never) : <TvRemoteItem item={item()} />)}
          </For>
        </Provider>
      </div>
    </div>
  );
}

/** Props of `TvRemote.Item`: one picture, and what is in its frame. */
export interface TvRemoteItemProps<T extends TvShelfItem = TvShelfItem> extends ElementProps<"span"> {
  /** The picture that is drawn, with its title. */
  item: T;
  /** What is in its frame. The frame grows, leans and opens by itself. @default the picture */
  children?: PartChildren<Drawn<TvRemoteItemState<T>>>;
}

/** One picture on a shelf, which leans under the finger while it has the focus. */
export function TvRemoteItem<T extends TvShelfItem = TvShelfItem>(props: TvRemoteItemProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["children", "class", "item", "style"]);
  const { isAwake, shelves } = useShelves("TvRemote.Item");
  const focusedColumn = inside(useContext(ShelfContext), "TvRemote.Item", "TvRemote.Shelf");
  /** Whether this picture has the focus. */
  const isFocused = (): boolean => focusedColumn() >= 0 && shelves.item() === local.item;
  const isHidden = untrack(() => shelves.isOpen() && isFocused());
  /** Our picture, for an app that adds to it. */
  const drawn = (): Content => <img alt="" src={local.item.src} />;
  const state: Drawn<TvRemoteItemState<T>> = {
    item: () => local.item,
    isFocused,
    isOpen: () => shelves.isOpen() && isFocused(),
    defaultChildren: drawn,
  };
  return (
    <span
      data-slot="tv-remote-item"
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      data-awake={isAwake() ? "" : undefined}
      data-focused={isFocused() ? "" : undefined}
      data-tv-item=""
      style={{ ...styleOf(local.style), visibility: isHidden ? "hidden" : undefined }}
    >
      {local.children === undefined ? drawn() : renderChildren(local.children, state)}
    </span>
  );
}
