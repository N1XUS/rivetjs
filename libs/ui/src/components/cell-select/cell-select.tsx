import type { ButtonProps } from "@rivetjs/cdk/button";
import { Label as LabelPrimitive } from "@rivetjs/cdk/label";
import type { LabelProps as LabelPrimitiveProps } from "@rivetjs/cdk/label";
import { Select as SelectPrimitive } from "@rivetjs/cdk/select/parts";
import type {
  SelectPartsProps,
  SelectPartsRenderProps,
  SelectValueRenderProps,
} from "@rivetjs/cdk/select/parts";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CellSelectVariants } from "../../../styles/src/components/cell-select/index.ts";
import { cellSelectVariants } from "../../../styles/src/components/cell-select/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { accessorIfLive, hasLiveProp, splitLive } from "../../utils/live.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import { ListBoxItemWithIndicator, type ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { isSlot } from "@rivetjs/runtime/slot";
import { DEV } from "#dev";
import { ListMotionContext, motionOf } from "../../utils/motion-context.ts";
import type { SelectIconProps, SelectPanelProps, SelectTextProps } from "../../utils/small-select.tsx";
import {
  selectClass,
  selectIcon,
  selectPanel,
  selectText,
  selectTrigger,
  SmallSelectContext,
} from "../../utils/small-select.tsx";

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof cellSelectVariants>;

/** The classes that were already made, by variant. */
const SLOTS: Record<string, Slots> = {};
/** The classes of all parts for one variant, made once. */
const slotsFor = (variant: CellSelectVariants["variant"]): Slots =>
  (SLOTS[String(variant)] ??= cellSelectVariants({ variant }));

/** Props of the cell that opens a list to choose from. */
type CellSelectRootProps<M extends "single" | "multiple" = "single", T extends object = object> = Omit<
  SelectPartsProps<M>,
  "children"
> &
  CellSelectVariants & {
    /**
     * What is chosen here, at the start of the cell. With it (or `items`) the root draws cell, panel and
     * list, and children are the options.
     */
    label?: Content;
    /**
     * `false` turns all motion off: the panel that comes out of the field, the value that changes, the options that move to their new
     * places, the mark under the pointer. `true` also lets options written by hand move when some come or go. The panel and the value read
     * it once.
     * @default true, options only for `items` of the list
     */
    isAnimated?: boolean;
  } & (
    | {
        /** Not given: the options are written by hand. */
        items?: undefined;
        /** The options, next to a `label`. Without one: `CellSelect.Trigger` and `CellSelect.Popover`. */
        children?: SelectPartsProps<M>["children"];
      }
    | {
        /** The options as data. The root then draws cell, panel and list itself. */
        items: Iterable<T>;
        /** Draws one option of `items`, mostly as a `CellSelect.Item`. */
        children?: (item: T) => Content;
      }
  );

/**
 * The cell of a settings list. It holds what is chosen, and draws its parts itself when it gets a `label` or
 * `items`.
 */
function CellSelectRoot<M extends "single" | "multiple" = "single", T extends object = object>(
  props: CellSelectRootProps<M, T>,
): JSX.Element {
  const [local, rest] = splitLive(props as CellSelectRootProps, [
    "children",
    "class",
    "isAnimated",
    "items",
    "label",
    "variant",
  ]);
  const select = {
    isLive: hasLiveProp(local, ["variant"]),
    /** The classes for the color the cell has now. */
    slots: () => slotsFor(local.variant),
  };
  const cls = selectClass<SelectPartsRenderProps>(local, select, "base");
  // Parts of the app next to `items` win, and the developer is warned. Decided once.
  const compound = local.items !== undefined && isSlot(local.children);
  if (DEV && compound) DEV.itemsIgnored("CellSelect");
  const auto = !compound && (local.label !== undefined || local.items !== undefined);
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <SelectPrimitive data-slot="cell-select" {...(rest as SelectPartsProps)} class={cls as never}>
      {auto ? (
        <>
          <CellSelectTrigger>
            {local.label !== undefined && <CellSelectLabel>{local.label}</CellSelectLabel>}
            <CellSelectValue />
            <CellSelectIndicator />
          </CellSelectTrigger>
          <CellSelectPopover>
            <ListBoxRoot items={accessorIfLive(local, "items") as Iterable<object> | undefined}>
              {local.children as never}
            </ListBoxRoot>
          </CellSelectPopover>
        </>
      ) : (
        (local.children as SelectPartsProps["children"])
      )}
    </SelectPrimitive>
  );

  return (
    <Provider token={SmallSelectContext} value={select}>
      <Provider token={ListMotionContext} value={motionOf(local, false)}>
        {content()}
      </Provider>
    </Provider>
  );
}

/** Props of the button that is the whole cell. */
interface CellSelectTriggerProps extends ButtonProps {}

/** The whole cell as one button. A press opens the list. */
const CellSelectTrigger: (props: CellSelectTriggerProps) => JSX.Element =
  selectTrigger("cell-select-trigger");

/** Props of the text at the start of the cell. */
interface CellSelectLabelProps extends LabelPrimitiveProps {}

/** The text at the start of the cell, which also names the select for screen readers. */
const CellSelectLabel = (props: CellSelectLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const select = useContext(SmallSelectContext);
  return (
    <LabelPrimitive
      data-slot="cell-select-label"
      {...(rest as object)}
      class={composeSlotClassName(select.slots?.().label, local.class as string | undefined)}
    />
  );
};

/** Props of the text that says what is chosen. */
interface CellSelectValueProps extends SelectTextProps {}

/**
 * What is chosen, at the end of the cell, or the placeholder. Give it a function as children to write it your
 * way.
 */
const CellSelectValue: (props: CellSelectValueProps) => JSX.Element = selectText("cell-select-value");

/** Props of the arrow at the end of the cell. */
interface CellSelectIndicatorProps extends SelectIconProps {
  /** An icon of yours, which turns around while the list is open. @default an arrow that folds into a line */
  children?: Content;
}

/** The arrow at the end of the cell, which shows if the list is open. */
const CellSelectIndicator: (props: CellSelectIndicatorProps) => JSX.Element = selectIcon(
  "cell-select-indicator",
  // Two bars drawn by CSS (`morph-icon.css`, TW-149).
  (classOf, isOpen, rest) => (
    <dom.span
      aria-hidden="true"
      class={[classOf(), "morph-chevron"].join(" ").trim()}
      data-open={isOpen() || undefined}
      data-slot="cell-select-default-indicator"
      {...(rest as {})}
    />
  ),
);

/** Props of the panel with the options. */
interface CellSelectPopoverProps extends SelectPanelProps {}

/** The panel with the options. It opens under the end of the cell, unless `placement` says otherwise. */
const CellSelectPopover: (props: CellSelectPopoverProps) => JSX.Element = selectPanel("cell-select-popover");

/** Props of one option in the list. */
interface CellSelectItemProps<T extends object = object> extends ListBoxItemRootProps<T> {}

/** One option with a mark while it is chosen. A plain text in it is also what is found by typing. */
const CellSelectItem = ListBoxItemWithIndicator as <T extends object = object>(
  props: CellSelectItemProps<T>,
) => JSX.Element;

export {
  CellSelectRoot,
  CellSelectTrigger,
  CellSelectLabel,
  CellSelectValue,
  CellSelectIndicator,
  CellSelectPopover,
  CellSelectItem,
  SmallSelectContext as CellSelectContext,
};

export type {
  CellSelectRootProps,
  CellSelectTriggerProps,
  CellSelectLabelProps,
  CellSelectValueProps,
  CellSelectIndicatorProps,
  CellSelectPopoverProps,
  CellSelectItemProps,
  SelectValueRenderProps as CellSelectValueRenderProps,
};
