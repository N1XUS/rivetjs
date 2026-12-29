import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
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
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronsUpDown } from "lucide";

import { inlineSelectVariants } from "../../../styles/src/components/inline-select/index.ts";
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

/** What the root shares with the parts inside. Empty for parts that stand outside of an `InlineSelect`. */
interface InlineSelectContext {
  /** Set inside of an `InlineSelect`: parts outside of one take only the classes of the app. */
  inInline?: true;
}

/** Connects the root with the trigger, the value and the panel inside. */
const InlineSelectContext = createContext<InlineSelectContext>({});

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof inlineSelectVariants>;

/** The classes of all parts, made once for the first select of the page. */
let SLOTS: Slots | undefined;
/** Gives the classes of all parts, and makes them the first time it is asked. */
const slots = (): Slots => (SLOTS ??= inlineSelectVariants());
/** Gives a part its classes, or `undefined` when it stands outside of an `InlineSelect`. */
const slotsOf = (context: InlineSelectContext): Slots | undefined => (context.inInline ? slots() : undefined);

/** What the panel tells the parts inside: they stand on a plain surface. */
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the whole select: what can be chosen, what is chosen, and what happens on a change. */
type InlineSelectRootProps<M extends "single" | "multiple" = "single", T extends object = object> = Omit<
  SelectPartsProps<M>,
  "children"
> & {
  /**
   * `false` turns all motion off: the panel that comes out of the field, the value that changes, the options
   * that move to their new places, the mark under the pointer. `true` also lets options written by hand move
   * when some come or go. The panel and the value read it once.
   * @default true, options only for `items` of the list
   */
  isAnimated?: boolean;
} & (
    | {
        /** Left out: the options stand in `children`. */
        items?: undefined;
        /** The parts of the select in your order. */
        children?: SelectPartsProps<M>["children"];
      }
    | {
        /**
         * The options as data. The root then makes trigger, panel and list itself. Ignored when `children`
         * are parts.
         */
        items: Iterable<T>;
        /** Gives the `InlineSelect.Item` for one entry of `items`. */
        children?: (item: T) => Content;
      }
  );

/** What every `InlineSelect` shares, the same for all because it has no choices. */
const CONTEXT_VALUE: InlineSelectContext = { inInline: true };

/**
 * The whole select, drawn as a `span` so it can stand in the middle of a sentence. It keeps what is chosen,
 * and knows whether the list is open.
 */
function InlineSelectRoot<M extends "single" | "multiple" = "single", T extends object = object>(
  props: InlineSelectRootProps<M, T>,
): JSX.Element {
  const [local, rest] = splitLive(props as InlineSelectRootProps, [
    "children",
    "class",
    "isAnimated",
    "items",
  ]);
  /** The class of the select, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slots().base()) as
      string | ((v: SelectPartsRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: SelectPartsRenderProps) => renderClass(classOf(), values)
    : classOf();
  // Parts as children win over `items`. Decided once: a later change of either does not switch the form.
  const compound = local.items !== undefined && isSlot(local.children);
  if (DEV && compound) DEV.itemsIgnored("InlineSelect");
  const auto = !compound && local.items !== undefined;
  /** The select with its parts, made inside the providers because JSX makes its elements at once. */
  const content = () => (
    <SelectPrimitive
      data-slot="inline-select"
      {...(rest as SelectPartsProps)}
      class={cls as never}
      // A `span`: a `div` would close the paragraph around it.
      render={(attrs: object) => <span {...attrs} />}
    >
      {auto ? (
        <>
          <InlineSelectTrigger>
            <InlineSelectValue />
            <InlineSelectIndicator />
          </InlineSelectTrigger>
          <InlineSelectPopover>
            <ListBoxRoot items={accessorIfLive(local, "items") as Iterable<object> | undefined}>
              {local.children as never}
            </ListBoxRoot>
          </InlineSelectPopover>
        </>
      ) : (
        (local.children as SelectPartsProps["children"])
      )}
    </SelectPrimitive>
  );

  return (
    <Provider token={InlineSelectContext} value={CONTEXT_VALUE}>
      <Provider token={ListMotionContext} value={motionOf(local, false)}>
        {content()}
      </Provider>
    </Provider>
  );
}

/** Props of the button that shows the value and opens the list. */
interface InlineSelectTriggerProps extends ButtonProps {}

/**
 * The button between the words of the text. It shows what is chosen, in the font of the text, and opens the
 * list.
 */
const InlineSelectTrigger = (props: InlineSelectTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(InlineSelectContext);
  /** The class of the trigger, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as
      string | ((v: ButtonRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();
  return <Button class={cls as never} data-slot="inline-select-trigger" {...(rest as ButtonProps)} />;
};

/** Props of the text of what is chosen. `children` may be a function that draws it another way. */
interface InlineSelectValueProps extends Omit<SelectValuePrimitiveProps, "motion"> {}

/**
 * What is chosen, or the placeholder while nothing is. A long one is cut off at
 * `--inline-select-value-max-width`.
 */
const InlineSelectValue = (props: InlineSelectValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(InlineSelectContext);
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
      data-slot="inline-select-value"
      motion={isStill ? undefined : moveValue}
      {...(rest as SelectValuePrimitiveProps)}
    >
      {local.children as never}
    </SelectValuePrimitive>
  );
};

/** Props of the arrows after the value. */
interface InlineSelectIndicatorProps {
  /**
   * An icon of yours in place of the arrows. It gets `data-open` around it while the list is open.
   * @default an arrow up and an arrow down
   */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The small arrows after the value, which say that there is a list. Screen readers skip them. */
const InlineSelectIndicator = (props: InlineSelectIndicatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(InlineSelectContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  /** Whether the list is open now. Outside of an `InlineSelect` it never is. */
  const isOpen = (): boolean => state?.isOpen() ?? false;
  if (local.children) {
    return (
      <dom.span
        {...(rest as {})}
        aria-hidden="true"
        class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
        data-slot="inline-select-indicator"
        data-open={isOpen() || undefined}
      >
        {local.children}
      </dom.span>
    );
  }
  return (
    <Icon
      icon={ChevronsUpDown}
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      data-open={isOpen() || undefined}
      data-slot="inline-select-default-indicator"
      {...(rest as {})}
    />
  );
};

/** Props of the panel with the list, which opens at the trigger. */
interface InlineSelectPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel, as a rule a `ListBox` with the options. */
  children: Content;
  /**
   * The panel comes out of the text and goes back into it. `false`: a short fade, as styles alone can do it.
   * Read once.
   * @default `isAnimated` of the InlineSelect, else true
   */
  isAnimated?: boolean;
}

/**
 * The panel with the list. It comes out of the text, below the end of the trigger unless `placement` says
 * otherwise.
 */
const InlineSelectPopover = (props: InlineSelectPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
  const context = useContext(InlineSelectContext);
  const field = useContext(ListMotionContext);
  const motion = (local.isAnimated ?? field.isAnimated) === false ? undefined : attachPanelMotion;
  /** The class of the panel, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.popover()) as
      string | ((v: PopoverRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: PopoverRenderProps) => renderClass(classOf(), values)
    : classOf();
  /** The panel, made inside the provider: a `Card` or an `Accordion` in it knows it is on a surface. */
  const content = () => (
    <PopoverPrimitive
      {...(rest as PopoverPrimitiveProps)}
      class={cls as never}
      data-slot="inline-select-popover"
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

/** Props of one option of the list. */
interface InlineSelectItemProps<T extends object = object> extends ListBoxItemRootProps<T> {}

/** One option with the mark of what is chosen. Its text for typing ahead comes from plain text children. */
const InlineSelectItem = ListBoxItemWithIndicator as <T extends object = object>(
  props: InlineSelectItemProps<T>,
) => JSX.Element;

export {
  InlineSelectRoot,
  InlineSelectTrigger,
  InlineSelectValue,
  InlineSelectIndicator,
  InlineSelectPopover,
  InlineSelectItem,
  InlineSelectContext,
};

export type {
  InlineSelectRootProps,
  InlineSelectTriggerProps,
  InlineSelectValueProps,
  InlineSelectIndicatorProps,
  InlineSelectPopoverProps,
  InlineSelectItemProps,
  SelectValueRenderProps as InlineSelectValueRenderProps,
};
