import { SelectionIndicator } from "@rivetjs/cdk/selection-indicator";
import { ToggleButton as ToggleButtonPrimitive } from "@rivetjs/cdk/toggle-button";
import type {
  ToggleButtonProps as ToggleButtonPrimitiveProps,
  ToggleButtonRenderProps,
} from "@rivetjs/cdk/toggle-button";
import {
  ToggleButtonGroup as ToggleButtonGroupPrimitive,
  ToggleGroupStateContext,
} from "@rivetjs/cdk/toggle-button-group";
import { isKeySelected, selectedKeysOf } from "@rivetjs/cdk/state/toggle-group";
import type {
  ToggleButtonGroupProps as ToggleButtonGroupPrimitiveProps,
  ToggleButtonGroupRenderProps,
} from "@rivetjs/cdk/toggle-button-group";
import type { Key } from "@rivetjs/cdk/collections/types";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { SegmentVariants } from "../../../styles/src/components/segment/index.ts";
import { segmentVariants } from "../../../styles/src/components/segment/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { moveSegment } from "./segment-motion.ts";

/** What the segment shares with the parts inside. */
interface SegmentContext {
  /** Set inside of a `Segment`: parts outside of one take only the classes of the app. */
  inSegment?: true;
  /** How large the items are, for their classes. */
  size?: SegmentVariants["size"];
  /** The look of the track, for the classes of the parts. */
  variant?: SegmentVariants["variant"];
}

/** Connects the segment with the parts inside. */
const SegmentContext = createContext<SegmentContext>({});

/** The functions that give the class of each part. */
type SegmentSlots = ReturnType<typeof segmentVariants>;

/** The classes that were already made, by size and variant. */
const SLOTS: Record<string, SegmentSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (size: SegmentVariants["size"], variant: SegmentVariants["variant"]): SegmentSlots =>
  (SLOTS[`${size}|${variant}`] ??= segmentVariants({ size, variant }));

/** The classes for a part, `undefined` outside of a `Segment`. */
const slotsOf = (context: SegmentContext): SegmentSlots | undefined =>
  context.inSegment ? slotsFor(context.size, context.variant) : undefined;

/** Any signal that holds a key: `Signal<Key | null>`, `Signal<string>`, `Signal<"week" | "month">`. */
type KeySignal = (() => Key | null) & {
  /** Writes the key of the item that was chosen. */
  set: (value: never) => unknown;
};

/** Props of a row of options of which one is chosen. */
interface SegmentRootProps
  extends
    Omit<
      ToggleButtonGroupPrimitiveProps,
      | "selectionMode"
      | "selectedKeys"
      | "defaultSelectedKeys"
      | "onSelectionChange"
      | "selectedKey"
      | "defaultSelectedKey"
    >,
    SegmentVariants {
  /**
   * The `id` of the chosen item, when the app holds it. A signal is written when people choose another one.
   */
  selectedKey?: Key | null | KeySignal;
  /** The `id` of the item that is chosen at the start, when the segment holds it itself. */
  defaultSelectedKey?: Key;
  /**
   * Called with the `id` of the item that was chosen, or with `null` when `allowsEmptySelection` lets a press
   * take the choice back. Read once.
   */
  onSelectionChange?: (key: Key | null) => void;
  /** Lets people press the chosen item again, so that none is chosen. @default false */
  allowsEmptySelection?: boolean;
  /** Lets the mark glide to the chosen item and be pulled there. With `false` it jumps. @default true */
  isAnimated?: boolean;
  /** The items, with separators between them if you like. */
  children?: Content;
}

/** The props that the parts inside need for their classes. */
const CONTEXT_PROPS = ["size", "variant"] as const;

/**
 * A row of a few options of which one is chosen, such as day, week or month. A mark glides to the chosen one.
 */
const SegmentRoot = (props: SegmentRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "size",
    "variant",
    "onSelectionChange",
    "allowsEmptySelection",
    "isAnimated",
  ]);
  const onChange = local.onSelectionChange;
  const contextValue: SegmentContext = hasLiveProp(local, CONTEXT_PROPS)
    ? {
        inSegment: true,
        /** Read again on every use, as the prop is live. */
        get size() {
          return local.size;
        },
        /** Read again on every use, as the prop is live. */
        get variant() {
          return local.variant;
        },
      }
    : { inSegment: true, size: local.size, variant: local.variant };
  /** The class of the segment, ours and the app's together. */
  const classOf = (): string | ((values: ToggleButtonGroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.size, local.variant).base());
  const cls = hasLiveProp(local, ["class", "size", "variant"])
    ? (values: ToggleButtonGroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  /** Whether the mark glides, as the app says now. */
  const isAnimated = () => local.isAnimated !== false;
  const motion = moveSegment({
    /** Read at each use, so that a later change counts. */
    get isDisabled() {
      return !isAnimated();
    },
    indicator: "[data-slot=segment-indicator]",
  });
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <ToggleButtonGroupPrimitive
      data-slot="segment"
      data-segment-motion={isAnimated() ? "" : undefined}
      motion={motion}
      disallowEmptySelection={!local.allowsEmptySelection}
      {...(rest as ToggleButtonGroupPrimitiveProps)}
      class={cls as never}
      selectionMode="single"
      onSelectionChange={(keys: Set<Key>) => {
        onChange?.(keys.values().next().value ?? null);
      }}
    >
      {local.children}
    </ToggleButtonGroupPrimitive>
  );

  return (
    <Provider token={SegmentContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of one option of a segment. */
interface SegmentItemProps extends Omit<
  ToggleButtonPrimitiveProps,
  "children" | "isSelected" | "defaultSelected" | "onChange"
> {
  /** The key of the item, which `selectedKey` and `onSelectionChange` speak of. */
  id: Key;
  /** A word or an icon, or a function that gets the state of the button and returns what is shown. */
  children?: Content | ((values: ToggleButtonRenderProps) => Content);
}

/** One option of a segment, a button that is chosen with a press. */
const SegmentItem = (props: SegmentItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SegmentContext);
  /** The class of the item, ours and the app's together. */
  const classOf = (): string | ((values: ToggleButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.item());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_PROPS)
      ? (values: ToggleButtonRenderProps) => renderClass(classOf(), values)
      : classOf();
  const children = local.children;
  const group = useContext(ToggleGroupStateContext);
  const key = props.id;
  const own = props.excludeFromTabOrder;
  const tabStop = {
    /**
     * Whether the Tab key passes this item. Once an item is chosen, Tab reaches only that one, and the arrow
     * keys the others.
     */
    exclude: () =>
      (typeof own === "function" ? own() : !!own) ||
      (!!group && selectedKeysOf(group).size > 0 && !isKeySelected(group, key)),
  };
  const indicatorClass = slotsOf(context)?.indicator();
  const labelClass = slotsOf(context)?.label();

  if (typeof children === "function" && !isSlot(children))
    return (
      <ToggleButtonPrimitive
        data-slot="segment-item"
        {...(rest as ToggleButtonPrimitiveProps)}
        class={cls as never}
        excludeFromTabOrder={tabStop.exclude}
      >
        {(values: ToggleButtonRenderProps) => (
          <>
            <SelectionIndicator class={indicatorClass} data-slot="segment-indicator" />
            <span class={labelClass} data-slot="segment-label">
              {(children as (v: ToggleButtonRenderProps) => Content)(values)}
            </span>
          </>
        )}
      </ToggleButtonPrimitive>
    );
  return (
    <ToggleButtonPrimitive
      data-slot="segment-item"
      {...(rest as ToggleButtonPrimitiveProps)}
      class={cls as never}
      excludeFromTabOrder={tabStop.exclude}
    >
      <SelectionIndicator class={indicatorClass} data-slot="segment-indicator" />
      <span class={labelClass} data-slot="segment-label">
        {children as Content}
      </span>
    </ToggleButtonPrimitive>
  );
};

/** Props of the thin line between two items. */
interface SegmentSeparatorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the thin line when it is drawn as a `span`, as it is without `render`. */
type SegmentSeparatorSpanProps = SegmentSeparatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof SegmentSeparatorProps>;

/** A thin line between two items. Screen readers pass it. */
const SegmentSeparator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: SegmentSeparatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SegmentSeparatorSpanProps, ["class"]);
  const context = useContext(SegmentContext);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.separator, local.class)}
      data-slot="segment-separator"
      {...rest}
    />
  );
};

export { SegmentRoot, SegmentItem, SegmentSeparator, SegmentContext };
export type {
  SegmentRootProps,
  SegmentItemProps,
  SegmentSeparatorProps,
  SegmentSeparatorSpanProps,
  ToggleButtonRenderProps as SegmentItemRenderProps,
};
