import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { Label as LabelPrimitive } from "@rivetjs/cdk/label";
import type { LabelProps as LabelPrimitiveProps } from "@rivetjs/cdk/label";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import {
  Select as SelectPrimitive,
  SelectStateContext,
  SelectValue as SelectValuePrimitive,
} from "@rivetjs/cdk/select/parts";
import type {
  SelectPartsProps,
  SelectPartsRenderProps,
  SelectState,
  SelectValueProps as SelectValuePrimitiveProps,
  SelectValueRenderProps,
} from "@rivetjs/cdk/select/parts";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CellSelectVariants } from "../../../styles/src/components/cell-select/index.ts";
import { cellSelectVariants } from "../../../styles/src/components/cell-select/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { accessorIfLive, hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import { ListBoxItemWithIndicator, type ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { isSlot } from "@rivetjs/runtime/slot";
import { DEV } from "#dev";
import { ListMotionContext, motionOf } from "../../utils/motion-context.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { moveValue } from "../../utils/value-motion.ts";

/** What the cell shares with the parts inside. */
interface CellSelectContext {
  /** Set inside of a `CellSelect`: parts outside of one take only the classes of the app. */
  inCell?: true;
  /** A grey cell for the page, or one in the color of a card (`secondary`) for a grey container. */
  variant?: CellSelectVariants["variant"];
}

/** Connects the cell with the parts inside. */
const CellSelectContext = createContext<CellSelectContext>({});

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof cellSelectVariants>;

/** The classes that were already made, by variant. */
const SLOTS: Record<string, Slots> = {};
/** The classes of all parts for one variant, made once. */
const slotsFor = (variant: CellSelectVariants["variant"]): Slots =>
  (SLOTS[String(variant)] ??= cellSelectVariants({ variant }));
/** The classes for a part, `undefined` outside of a `CellSelect`. */
const slotsOf = (context: CellSelectContext): Slots | undefined =>
  context.inCell ? slotsFor(context.variant) : undefined;

/** The panel is a surface of its own, whatever the cell stands on. */
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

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
  const contextValue: CellSelectContext = hasLiveProp(local, ["variant"])
    ? {
        inCell: true,
        /** Read again on every use, as the prop is live. */
        get variant() {
          return local.variant;
        },
      }
    : { inCell: true, variant: local.variant };
  /** The class of the cell, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsFor(local.variant).base()) as
      string | ((v: SelectPartsRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: SelectPartsRenderProps) => renderClass(classOf(), values)
    : classOf();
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
    <Provider token={CellSelectContext} value={contextValue}>
      <Provider token={ListMotionContext} value={motionOf(local, false)}>
        {content()}
      </Provider>
    </Provider>
  );
}

/** Props of the button that is the whole cell. */
interface CellSelectTriggerProps extends ButtonProps {}

/** The whole cell as one button. A press opens the list. */
const CellSelectTrigger = (props: CellSelectTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSelectContext);
  /** The class of the trigger, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as
      string | ((v: ButtonRenderProps) => string);
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["variant"])
      ? (values: ButtonRenderProps) => renderClass(classOf(), values)
      : classOf();
  return <Button class={cls as never} data-slot="cell-select-trigger" {...(rest as ButtonProps)} />;
};

/** Props of the text at the start of the cell. */
interface CellSelectLabelProps extends LabelPrimitiveProps {}

/** The text at the start of the cell, which also names the select for screen readers. */
const CellSelectLabel = (props: CellSelectLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(CellSelectContext);
  return (
    <LabelPrimitive
      data-slot="cell-select-label"
      {...(rest as object)}
      class={composeSlotClassName(slotsOf(context)?.label, local.class as string | undefined)}
    />
  );
};

/** Props of the text that says what is chosen. */
interface CellSelectValueProps extends Omit<SelectValuePrimitiveProps, "motion"> {}

/**
 * What is chosen, at the end of the cell, or the placeholder. Give it a function as children to write it your
 * way.
 */
const CellSelectValue = (props: CellSelectValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CellSelectContext);
  const isStill = useContext(ListMotionContext).isAnimated === false;
  /** The class of the value, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.value()) as
      string | ((v: SelectValueRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: SelectValueRenderProps) => renderClass(classOf(), values)
    : classOf();
  return (
    <SelectValuePrimitive
      class={cls as never}
      data-slot="cell-select-value"
      motion={isStill ? undefined : moveValue}
      {...(rest as SelectValuePrimitiveProps)}
    >
      {local.children as never}
    </SelectValuePrimitive>
  );
};

/** Props of the arrow at the end of the cell. */
interface CellSelectIndicatorProps {
  /** An icon of yours, which turns around while the list is open. @default an arrow that folds into a line */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The arrow at the end of the cell, which shows if the list is open. */
const CellSelectIndicator = (props: CellSelectIndicatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CellSelectContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  /** Whether the list is open. Closed outside of a select. */
  const isOpen = (): boolean => state?.isOpen() ?? false;
  if (local.children) {
    return (
      <dom.span
        {...(rest as {})}
        aria-hidden="true"
        class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
        data-slot="cell-select-indicator"
        data-open={isOpen() || undefined}
      >
        {local.children}
      </dom.span>
    );
  }
  // Two bars drawn by CSS (`morph-icon.css`, TW-149).
  return (
    <dom.span
      aria-hidden="true"
      class={[composeSlotClassName(slotsOf(context)?.indicator, local.class), "morph-chevron"]
        .join(" ")
        .trim()}
      data-open={isOpen() || undefined}
      data-slot="cell-select-default-indicator"
      {...(rest as {})}
    />
  );
};

/** Props of the panel with the options. */
interface CellSelectPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** The list to choose from, mostly a `ListBox`. */
  children: Content;
  /**
   * The panel comes out of the field and goes back into it. `false`: a short fade, as styles alone can do it. Read once.
   * @default `isAnimated` of the CellSelect, else true
   */
  isAnimated?: boolean;
}

/** The panel with the options. It opens under the end of the cell, unless `placement` says otherwise. */
const CellSelectPopover = (props: CellSelectPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(CellSelectContext);
  const field = useContext(ListMotionContext);
  const motion = (local.isAnimated ?? field.isAnimated) === false ? undefined : attachPanelMotion;
  /** The class of the panel, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.popover()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <PopoverPrimitive
      {...(rest as PopoverPrimitiveProps)}
      class={cls as never}
      data-slot="cell-select-popover"
      motion={motion}
      placement={local.placement ?? "bottom end"}
    >
      {local.children}
    </PopoverPrimitive>
  );
  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
      {content()}
    </Provider>
  );
};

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
  CellSelectContext,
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
