// SelectGrid: pictures that are selected by sweeping over them and resized by pinching. Spec:
// docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachSelectGrid` of `@rivetjs/cdk/select-grid`; this file is markup, the two values and labels.
// - The server renders the grid with its selection. Nothing runs before the first press, focus or key.
import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachSelectGrid } from "@rivetjs/cdk/select-grid";
import type { SelectGridController } from "@rivetjs/cdk/select-grid";
import { Icon } from "@rivetjs/kit/icon";
import { computed, createContext, memberKeys, onCleanup, selector, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { selectGridVariants } from "../../../styles/src/components/select-grid/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";

const SLOTS = selectGridVariants();
const asSet = (keys: Iterable<string>): ReadonlySet<string> => (keys instanceof Set ? keys : new Set(keys));
const NOTHING: ReadonlySet<string> = new Set();

interface SelectGridContextValue {
  isSelected: (id: string) => boolean;
  toggle: (item: HTMLElement) => void;
}

const SelectGridContext = createContext<SelectGridContextValue | undefined>(undefined);

/* -------------------------------------------------------------------------------------------------
 * SelectGrid Root
 * -----------------------------------------------------------------------------------------------*/
interface SelectGridRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "style" | "onSelectionChange"> {
  class?: string;
  /** What the pictures are: "Photos". */
  "aria-label"?: string;
  /** `SelectGrid.Item`s. */
  children?: Content;
  /** The selected ids: a signal of a `Set`, or a set or list with `onSelectionChange`. */
  selectedKeys?: Iterable<string> | Signal<ReadonlySet<string>> | (() => Iterable<string>);
  defaultSelectedKeys?: Iterable<string>;
  /** Called with every item that joins or leaves, also while the finger is down. */
  onSelectionChange?: (keys: ReadonlySet<string>) => void;
  /** Items in a row: a signal, or a value with `onColumnsChange`. */
  columns?: number | Signal<number> | (() => number);
  /** @default 4 */
  defaultColumns?: number;
  onColumnsChange?: (columns: number) => void;
  /** Where spreading two fingers stops. @default 3 */
  minColumns?: number;
  /** Where pinching stops. @default 6 */
  maxColumns?: number;
  /** Nothing can be selected or resized. */
  isDisabled?: boolean;
  /** No vibration. */
  isSilent?: boolean;
}

const SelectGridRoot = (props: SelectGridRootProps): JSX.Element => {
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
    "onColumnsChange",
    "onSelectionChange",
    "selectedKeys",
  ]);
  const grid = createRef<HTMLDivElement>();
  const selected = controllable<Iterable<string>, ReadonlySet<string>>(
    accessorIfLive(local, "selectedKeys") as Iterable<string> | (() => Iterable<string>) | undefined,
    local.defaultSelectedKeys ?? NOTHING,
    (keys) => local.onSelectionChange?.(keys),
  );
  const columns = controllable<number>(accessorIfLive(local, "columns") as SelectGridRootProps["columns"], local.defaultColumns ?? 4, (next) =>
    local.onColumnsChange?.(next),
  );
  const selectedSet = computed(() => asSet(selected.value()));
  const isSelected = selector(selectedSet, (id: string, keys: ReadonlySet<string>) => keys.has(id), { keys: memberKeys });
  let controller: SelectGridController | undefined;
  const attach = (): SelectGridController | undefined =>
    untrack(() => {
      const element = grid();
      if (!element) return undefined;
      return (controller ??= attachSelectGrid(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        get selectedKeys() {
          return untrack(() => asSet(controlledValue(selected)));
        },
        onSelectionChange: (keys) => setControlledValue(selected, () => keys),
        get columns() {
          return untrack(() => controlledValue(columns));
        },
        get minColumns() {
          return untrack(() => local.minColumns);
        },
        get maxColumns() {
          return untrack(() => local.maxColumns);
        },
        onColumnsChange: (next) => setControlledValue(columns, next),
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => controller?.destroy());
  return (
    <div
      role="group"
      {...rest}
      ref={grid}
      class={composeSlotClassName(SLOTS.base, local.class)}
      style={{ "--select-grid-columns": String(columns.value()) }}
      data-slot="select-grid"
      data-select-grid=""
      onPointerDown={(event) => attach()?.press(event)}
      onFocusIn={(event) => attach()?.focus(event)}
      onKeyDown={(event) => attach()?.key(event)}
    >
      <Provider token={SelectGridContext} value={{ isSelected, toggle: (item) => attach()?.toggle(item) }}>
        {local.children}
      </Provider>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SelectGrid Item
 * -----------------------------------------------------------------------------------------------*/
interface SelectGridItemProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "id" | "onClick" | "disabled" | "type"> {
  class?: string;
  /** The key of this item in `selectedKeys`. */
  id: string;
  /** A picture. Its `alt` is the name of the item, or give one in `aria-label`. */
  children?: Content;
  isDisabled?: boolean;
}

const SelectGridItem = (props: SelectGridItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "id", "isDisabled"]);
  const context = useContext(SelectGridContext)!;
  return (
    <button
      type="button"
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      data-slot="select-grid-item"
      data-select-item=""
      data-key={local.id}
      aria-pressed={context.isSelected(local.id) ? "true" : "false"}
      disabled={local.isDisabled}
      onClick={(event) => context.toggle(event.currentTarget)}
    >
      <span class={SLOTS.media()} data-slot="select-grid-media">
        {local.children}
      </span>
      <span class={SLOTS.check()} data-slot="select-grid-check">
        <Icon icon={Check} />
      </span>
    </button>
  );
};

export { SelectGridRoot, SelectGridItem };
export type { SelectGridRootProps, SelectGridItemProps };
