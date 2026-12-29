// Ported from HeroUI v3.2.6 packages/react/src/components/list-box/list-box.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ListBox as ListBoxPrimitive } from "@rivetjs/cdk/listbox";
import type { ListBoxProps as ListBoxPrimitiveProps, ListBoxRenderProps } from "@rivetjs/cdk/listbox";
import { isHidden } from "@rivetjs/cdk/collections/hidden";
import { attachRowMark } from "@rivetjs/cdk/row-mark";
import { useContext } from "@rivetjs/reactivity";
import { lazyComponent } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ListBoxVariants } from "../../../styles/src/components/list-box/index.ts";
import { listboxVariants } from "../../../styles/src/components/list-box/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { moveRows } from "../../utils/list-motion.ts";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ListMotionContext } from "../../utils/motion-context.ts";

/** Props of the list of options. */
interface ListBoxRootProps<T extends object = object> extends ListBoxPrimitiveProps<T>, ListBoxVariants {
  /**
   * Draws only the rows in view, for lists with hundreds of options. Give the list a fixed height.
   * @default false
   */
  virtualized?: boolean;
  /** The height of every row in px, needed with `virtualized`. @default 36 */
  rowHeight?: number;
  /**
   * The size of a `virtualized` list on the server, which cannot measure it.
   * @default { width: 800, height: 600 }
   */
  initialSize?: {
    /** The width of the list, in px. */
    width: number;
    /** The height of the list, in px, which decides how many rows the server draws. */
    height: number;
  };
  /**
   * Whether options move to their new places when some come, go or are filtered (`true` also for options written by hand). `false` also
   * turns off the mark that glides under the pointer. Only stacked lists move.
   * @default true for `items` and in a ComboBox or Autocomplete
   */
  isAnimated?: boolean;
}

// Loaded before the page is taken over where the server drew such a list, so that its first press is not lost.
const VirtualizedListBox = lazyComponent(() => import("./list-box-virtualized.tsx"));
if (
  typeof document !== "undefined" &&
  document.querySelector('[data-ui-virtualized="true"][data-slot="list-box"]')
) {
  await (
    VirtualizedListBox as typeof VirtualizedListBox & {
      /** Loads the code of the list without drawing it. */
      load: () => Promise<unknown>;
    }
  ).load();
}

/** A list of options that people pick from by pointer, arrow keys or typing. */
function ListBoxRoot<T extends object = object>(props: ListBoxRootProps<T>): JSX.Element {
  const [local, rest] = splitLive(props as ListBoxRootProps<object>, [
    "class",
    "variant",
    "virtualized",
    "rowHeight",
    "initialSize",
    "isAnimated",
  ]);
  /** Our class and the one of the app, which may depend on the state of the list. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, listboxVariants({ variant: local.variant })) as
      string | ((v: ListBoxRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: ListBoxRenderProps) => renderClass(classOf(), values)
    : classOf();

  const field = useContext(ListMotionContext);
  /** Whether options move, by the prop or by the field around the list. */
  const isAnimated = (): boolean | undefined => local.isAnimated ?? field.isAnimated;
  // The mark is the same on the server, where nothing says whether `items` will ever change.
  const isStack = rest.layout !== "grid" && rest.orientation !== "horizontal";
  const isMoving = isStack && (isAnimated() ?? (field.isFiltered || rest.items !== undefined));
  const motion = {
    rowMark: isStack && isAnimated() !== false ? attachRowMark : undefined,
    "data-list-motion": isMoving ? "" : undefined,
    beforeRowsChange:
      isMoving || (isStack && (hasLiveProp(local, ["isAnimated"]) || hasLiveProp(field, ["isAnimated"])))
        ? moveRows(undefined, isAnimated)
        : undefined,
  };

  // Collection registration is synchronous, including a closed picker's hidden build pass.
  if (local.virtualized && !isHidden()) {
    return (
      <VirtualizedListBox
        composed={cls as never}
        {...motion}
        {...rest}
        rowHeight={local.rowHeight}
        initialSize={local.initialSize}
      />
    );
  }
  return (
    <ListBoxPrimitive
      class={cls as never}
      data-slot="list-box"
      {...motion}
      {...(rest as ListBoxPrimitiveProps<object>)}
    />
  );
}

export { ListBoxRoot };

export type { ListBoxRootProps };
