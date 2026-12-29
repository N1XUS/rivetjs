import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachSelectGrid } from "@rivetjs/cdk/select-grid";
import type { SelectGridController } from "@rivetjs/cdk/select-grid";
import { computed, memberKeys, onCleanup, selector, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { SelectGridContext } from "./context.ts";
import type { SelectGridContextValue, SelectGridState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** The selected ids as a set, without a copy when they are one already. */
const asSet = (keys: Iterable<string>): ReadonlySet<string> => (keys instanceof Set ? keys : new Set(keys));
/** The selection at the start, when the app gave none. */
const NOTHING: ReadonlySet<string> = new Set();

/** Props of the grid, which holds the selection and the number of columns. */
export interface SelectGridRootProps extends Omit<
  JSX.IntrinsicElements["div"],
  "class" | "children" | "onSelectionChange"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Name of the grid for screen readers: what the pictures are, such as "Photos". */
  "aria-label"?: string;
  /** `SelectGrid.Item`s, and a `SelectGrid.Heading` between them. */
  children?: Content;
  /** The selected ids: a signal of a `Set`, or a set or list with `onSelectionChange`. */
  selectedKeys?: Iterable<string> | Signal<ReadonlySet<string>> | (() => Iterable<string>);
  /** The ids that are selected at the start, when the grid holds the selection itself. */
  defaultSelectedKeys?: Iterable<string>;
  /** Called with every item that joins or leaves, also while the finger is down. */
  onSelectionChange?: (keys: ReadonlySet<string>) => void;
  /**
   * Opens an item: a tap or a click while nothing is selected, and Enter. Holding an item or sweeping starts
   * the selection then, from there on a tap selects. Space always selects. Without it a tap and Enter
   * select.
   */
  onAction?: (id: string) => void;
  /** Items in a row: a signal, or a value with `onColumnsChange`. */
  columns?: number | Signal<number> | (() => number);
  /** Items in a row at the start, when the grid holds the number itself. @default 4 */
  defaultColumns?: number;
  /** Called when a pinch, a key or `setColumns` asks for another number of items in a row. */
  onColumnsChange?: (columns: number) => void;
  /** Where spreading two fingers stops, with the largest items. @default 3 */
  minColumns?: number;
  /** Where pinching two fingers stops, with the smallest items. @default 6 */
  maxColumns?: number;
  /** Keeps people from selecting and opening items and from changing their size. */
  isDisabled?: boolean;
  /** Turns off the vibration with which a phone answers a selected item. */
  isSilent?: boolean;
}

/** The grid of pictures: hold and sweep to select, pinch to change how many stand in a row. */
export const SelectGridRoot = (props: SelectGridRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "columns",
    "defaultColumns",
    "defaultSelectedKeys",
    "isDisabled",
    "isSilent",
    "maxColumns",
    "minColumns",
    "onAction",
    "onColumnsChange",
    "onFocusIn",
    "onKeyDown",
    "onPointerDown",
    "onSelectionChange",
    "ref",
    "selectedKeys",
    "style",
  ]);
  const grid = createRef<HTMLDivElement>();
  const selected = controllable<Iterable<string>, ReadonlySet<string>>(
    accessorIfLive(local, "selectedKeys") as Iterable<string> | (() => Iterable<string>) | undefined,
    local.defaultSelectedKeys ?? NOTHING,
    (keys) => local.onSelectionChange?.(keys),
  );
  const columns = controllable<number>(
    accessorIfLive(local, "columns") as SelectGridRootProps["columns"],
    local.defaultColumns ?? 4,
    (next) => local.onColumnsChange?.(next),
  );
  const selectedSet = computed(() => asSet(selected.value()));
  const isSelected = selector(selectedSet, (id: string, keys: ReadonlySet<string>) => keys.has(id), {
    keys: memberKeys,
  });
  const positions = computed(() => new Map([...selectedSet()].map((id, i) => [id, i])));
  let controller: SelectGridController | undefined;
  /** The code behind fingers and keys, made when it is first needed. */
  const attach = (): SelectGridController | undefined =>
    untrack(() => {
      const element = grid();
      if (!element) return undefined;
      return (controller ??= attachSelectGrid(element, {
        /** Read at each use, so that a later change counts. */
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        /** Read at each use, so that a later change counts. */
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        /** The selection as it is now, also when the app changed it. */
        get selectedKeys() {
          return untrack(() => asSet(controlledValue(selected)));
        },
        /** Keeps the new selection and tells the app. */
        onSelectionChange: (keys) => setControlledValue(selected, () => keys),
        /** Read at each use: without it a tap selects. */
        get onAction() {
          return untrack(() => local.onAction);
        },
        /** The number of columns as it is now, also when the app changed it. */
        get columns() {
          return untrack(() => controlledValue(columns));
        },
        /** Read at each use, so that a later change counts. */
        get minColumns() {
          return untrack(() => local.minColumns);
        },
        /** Read at each use, so that a later change counts. */
        get maxColumns() {
          return untrack(() => local.maxColumns);
        },
        /** Keeps the new number of columns and tells the app. */
        onColumnsChange: (next) => setControlledValue(columns, next),
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => controller?.destroy());
  const state: SelectGridState = {
    selectedKeys: selectedSet,
    isSelected,
    toggle: (id) => {
      const keys = new Set(untrack(() => asSet(controlledValue(selected))));
      if (!keys.delete(id)) keys.add(id);
      if (!untrack(() => local.isDisabled)) setControlledValue(selected, () => keys);
    },
    selectAll: () => attach()?.selectAll(),
    clear: () => attach()?.clear(),
    columns: () => columns.value(),
    setColumns: (next) =>
      untrack(() => {
        const wanted = Math.min(Math.max(Math.round(next), local.minColumns ?? 3), local.maxColumns ?? 6);
        // The behaviour first: it has to see where the pictures are now.
        attach();
        if (!local.isDisabled && wanted !== controlledValue(columns)) setControlledValue(columns, wanted);
      }),
  };
  const context: SelectGridContextValue = {
    state,
    positionOf: (id) => positions().get(id) ?? -1,
    isDisabled: () => !!local.isDisabled,
    click: (item) => attach()?.activate(item),
  };
  return (
    <div
      data-slot="select-grid"
      role="group"
      {...rest}
      ref={(element) => {
        (grid as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      style={{
        ...(typeof local.style === "object" ? local.style : undefined),
        "--select-grid-columns": String(columns.value()),
      }}
      data-select-grid=""
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        attach()?.press(event);
      }}
      onFocusIn={(event) => {
        appFirst(local.onFocusIn, event);
        attach()?.focus(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
    >
      <Provider token={SelectGridContext} value={context}>
        {local.children}
      </Provider>
    </div>
  );
};
