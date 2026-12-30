import type { ButtonProps } from "@rivetjs/cdk/button";
import { Select as SelectPrimitive } from "@rivetjs/cdk/select/parts";
import type {
  SelectPartsProps,
  SelectPartsRenderProps,
  SelectValueRenderProps,
} from "@rivetjs/cdk/select/parts";
import { Icon } from "@rivetjs/kit/icon";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronsUpDown } from "lucide";

import { inlineSelectVariants } from "../../../styles/src/components/inline-select/index.ts";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import { ListBoxItemWithIndicator, type ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { isSlot } from "@rivetjs/runtime/slot";
import { DEV } from "#dev";
import { ListMotionContext, motionOf } from "../../utils/motion-context.ts";
import type {
  SelectIconProps,
  SelectPanelProps,
  SelectTextProps,
  SmallSelect,
} from "../../utils/small-select.tsx";
import {
  selectClass,
  selectIcon,
  selectPanel,
  selectText,
  selectTrigger,
  SmallSelectContext,
} from "../../utils/small-select.tsx";

/** The functions that give the class of each part. */
type Slots = ReturnType<typeof inlineSelectVariants>;

/** The classes of all parts, made once for the first select of the page. */
let SLOTS: Slots | undefined;
/** Gives the classes of all parts, and makes them the first time it is asked. */
const slots = (): Slots => (SLOTS ??= inlineSelectVariants());
/** What every `InlineSelect` shares, the same for all because it has no choices. */
const INLINE: SmallSelect = { slots };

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
  const cls = selectClass<SelectPartsRenderProps>(local, INLINE, "base");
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
    <Provider token={SmallSelectContext} value={INLINE}>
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
const InlineSelectTrigger: (props: InlineSelectTriggerProps) => JSX.Element =
  selectTrigger("inline-select-trigger");

/** Props of the text of what is chosen. `children` may be a function that draws it another way. */
interface InlineSelectValueProps extends SelectTextProps {}

/**
 * What is chosen, or the placeholder while nothing is. A long one is cut off at
 * `--inline-select-value-max-width`.
 */
const InlineSelectValue: (props: InlineSelectValueProps) => JSX.Element = selectText("inline-select-value");

/** Props of the arrows after the value. */
interface InlineSelectIndicatorProps extends SelectIconProps {
  /**
   * An icon of yours in place of the arrows. It gets `data-open` around it while the list is open.
   * @default an arrow up and an arrow down
   */
  children?: Content;
}

/** The small arrows after the value, which say that there is a list. Screen readers skip them. */
const InlineSelectIndicator: (props: InlineSelectIndicatorProps) => JSX.Element = selectIcon(
  "inline-select-indicator",
  (classOf, isOpen, rest) => (
    <Icon
      icon={ChevronsUpDown}
      class={classOf()}
      data-open={isOpen() || undefined}
      data-slot="inline-select-default-indicator"
      {...(rest as {})}
    />
  ),
);

/** Props of the panel with the list, which opens at the trigger. */
interface InlineSelectPopoverProps extends SelectPanelProps {}

/**
 * The panel with the list. It comes out of the text, below the end of the trigger unless `placement` says
 * otherwise.
 */
const InlineSelectPopover: (props: InlineSelectPopoverProps) => JSX.Element =
  selectPanel("inline-select-popover");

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
  SmallSelectContext as InlineSelectContext,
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
