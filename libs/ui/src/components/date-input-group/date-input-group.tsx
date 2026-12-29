// Ported from HeroUI v3.2.6 packages/react/src/components/date-input-group/date-input-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  DateInput as DateInputPrimitive,
  DateSegment as DateSegmentPrimitive,
} from "@rivetjs/cdk/date-field";
import type {
  DateInputProps as DateInputPrimitiveProps,
  DateInputRenderProps,
  DateSegmentProps as DateSegmentPrimitiveProps,
  DateSegmentRenderProps,
} from "@rivetjs/cdk/date-field";
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { DateInputGroupVariants } from "../../../styles/src/components/date-input-group/index.ts";
import { dateInputGroupVariants } from "../../../styles/src/components/date-input-group/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `DateInputGroup`. */
type DateInputGroupContext = {
  /** Set inside of a `DateInputGroup`: parts outside of one take only the classes of the app. */
  inGroup?: true;
  /** The field takes the whole width of its parent. */
  fullWidth?: boolean;
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: DateInputGroupVariants["variant"];
};

/** Connects the root with the input and what stands around it. */
const DateInputGroupContext = createContext<DateInputGroupContext>({});

/** The functions that give the class of each part. */
type DateInputGroupSlots = ReturnType<typeof dateInputGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, DateInputGroupSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (
  fullWidth: boolean | undefined,
  variant: DateInputGroupVariants["variant"],
): DateInputGroupSlots =>
  (SLOTS[`${!!fullWidth}|${variant}`] ??= dateInputGroupVariants({ fullWidth, variant }));

/** Gives a part its classes, or `undefined` when it stands outside of a `DateInputGroup`. */
const slotsOf = (context: DateInputGroupContext): DateInputGroupSlots | undefined =>
  context.inGroup ? slotsFor(context.fullWidth, context.variant) : undefined;

/** Props of the box that looks like one field, around the input and what stands beside it. */
interface DateInputGroupRootProps extends GroupPrimitiveProps, DateInputGroupVariants {}

/** The box that looks like one field. The value lives in the date or time field around it. */
const DateInputGroupRoot = (props: DateInputGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fullWidth", "variant"]);
  const isLive = hasLiveProp(local, ["fullWidth", "variant"]);
  const contextValue: DateInputGroupContext = isLive
    ? {
        inGroup: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
      }
    : { inGroup: true, fullWidth: local.fullWidth, variant: local.variant };
  /** The class of the field, ours and the app's together. */
  const classOf = (): string | ((values: GroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.fullWidth, local.variant).base());
  const cls =
    isLive || hasLiveProp(local, ["class"])
      ? (values: GroupRenderProps) => renderClass(classOf(), values)
      : classOf();
  // A function: JSX makes its elements at once, and the parts need the provider around them.
  /** The box with its parts, made inside the provider. */
  const content = () => (
    <GroupPrimitive class={cls as never} data-slot="date-input-group" {...(rest as object)}>
      {local.children as Content}
    </GroupPrimitive>
  );

  return (
    <Provider token={DateInputGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of what stands before the date or time. */
interface DateInputGroupPrefixProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands before the date or time, as a rule an icon. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a plain part that is drawn as a `div`, the default. */
type DivPartProps = DateInputGroupPrefixProps & Omit<JSX.IntrinsicElements["div"], "children" | "class">;

/** The place before the date or time, as a rule for an icon. */
const DateInputGroupPrefix = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DateInputGroupPrefixProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DivPartProps, ["children", "class"]);
  const context = useContext(DateInputGroupContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.prefix, local.class)}
      data-slot="date-input-group-prefix"
      {...(rest as object)}
    >
      {local.children}
    </dom.div>
  );
};

/** Props of the row of places. `children` is a function that gives a `Segment` for each of them. */
interface DateInputGroupInputProps extends DateInputPrimitiveProps {}

/** The row of places to type into: day, month and year, or hour and minute, in the order of the language. */
const DateInputGroupInput = (props: DateInputGroupInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(DateInputGroupContext);
  /** The class of the row, ours and the app's together. */
  const classOf = (): string | ((values: DateInputRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.input());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["fullWidth", "variant"])
      ? (values: DateInputRenderProps) => renderClass(classOf(), values)
      : classOf();

  // The same input for dates and times: it takes the state of the field around it.
  return (
    <DateInputPrimitive
      class={cls as never}
      data-slot="date-input-group-input"
      {...(rest as DateInputPrimitiveProps)}
    />
  );
};

/** Props of one place, such as the month, or of the sign between two places. */
interface DateInputGroupSegmentProps extends DateSegmentPrimitiveProps {}

/** One place, such as the month. Numbers are typed into it and the arrow keys count it up and down. */
const DateInputGroupSegment = (props: DateInputGroupSegmentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(DateInputGroupContext);
  /** The class of the place, ours and the app's together. */
  const classOf = (): string | ((values: DateSegmentRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.segment());
  const cls = hasLiveProp(local, ["class"])
    ? (values: DateSegmentRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <DateSegmentPrimitive
      class={cls as never}
      data-slot="date-input-group-segment"
      {...(rest as DateSegmentPrimitiveProps)}
    />
  );
};

/** Props of the box around two inputs in one field. */
interface DateInputGroupInputContainerProps<
  E extends keyof JSX.IntrinsicElements = "div",
> extends DOMRenderProps<E, undefined> {
  /** The inputs of a range with the separator between them. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Holds start and end of a range in one field, and scrolls when they do not fit. */
const DateInputGroupInputContainer = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DateInputGroupInputContainerProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DivPartProps, ["children", "class"]);
  const context = useContext(DateInputGroupContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.inputContainer, local.class)}
      data-slot="date-input-group-input-container"
      {...(rest as object)}
    >
      {local.children}
    </dom.div>
  );
};

/** Props of what stands after the date or time. */
interface DateInputGroupSuffixProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands after the date or time, as a rule an icon or the button that opens the calendar. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The place after the date or time, for an icon or the button that opens the calendar. */
const DateInputGroupSuffix = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DateInputGroupSuffixProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DivPartProps, ["children", "class"]);
  const context = useContext(DateInputGroupContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.suffix, local.class)}
      data-slot="date-input-group-suffix"
      {...(rest as object)}
    >
      {local.children}
    </dom.div>
  );
};

export {
  DateInputGroupContext,
  DateInputGroupRoot,
  DateInputGroupInput,
  DateInputGroupInputContainer,
  DateInputGroupSegment,
  DateInputGroupPrefix,
  DateInputGroupSuffix,
};

export type {
  DateInputGroupRootProps,
  DateInputGroupInputProps,
  DateInputGroupInputContainerProps,
  DateInputGroupSegmentProps,
  DateInputGroupPrefixProps,
  DateInputGroupSuffixProps,
};
