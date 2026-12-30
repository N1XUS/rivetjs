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
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { DateInputGroupVariants } from "../../../styles/src/components/date-input-group/index.ts";
import { dateInputGroupVariants } from "../../../styles/src/components/date-input-group/index.ts";
import type { FramePartProps, InputFrame } from "../../utils/input-frame.tsx";
import { frameClass, framePart, InputFrameContext } from "../../utils/input-frame.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";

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

/** Props of the box that looks like one field, around the input and what stands beside it. */
interface DateInputGroupRootProps extends GroupPrimitiveProps, DateInputGroupVariants {}

/** The box that looks like one field. The value lives in the date or time field around it. */
const DateInputGroupRoot = (props: DateInputGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fullWidth", "variant"]);
  const frame: InputFrame = {
    isLive: hasLiveProp(local, ["fullWidth", "variant"]),
    slots: () => slotsFor(local.fullWidth, local.variant),
  };
  const cls = frameClass<GroupRenderProps>(local, frame, "base");
  // A function: JSX makes its elements at once, and the parts need the provider around them.
  /** The box with its parts, made inside the provider. */
  const content = () => (
    <GroupPrimitive class={cls as never} data-slot="date-input-group" {...(rest as object)}>
      {local.children as Content}
    </GroupPrimitive>
  );

  return (
    <Provider token={InputFrameContext} value={frame}>
      {content()}
    </Provider>
  );
};

/** Props of what stands before the date or time. */
interface DateInputGroupPrefixProps<E extends keyof JSX.IntrinsicElements = "div"> extends FramePartProps<E> {
  /** What stands before the date or time, as a rule an icon. */
  children?: Content;
}

/** The place before the date or time, as a rule for an icon. */
const DateInputGroupPrefix = framePart("prefix", "date-input-group-prefix");

/** Props of the row of places. `children` is a function that gives a `Segment` for each of them. */
interface DateInputGroupInputProps extends DateInputPrimitiveProps {}

/** The row of places to type into: day, month and year, or hour and minute, in the order of the language. */
const DateInputGroupInput = (props: DateInputGroupInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const cls = frameClass<DateInputRenderProps>(local, useContext(InputFrameContext), "input");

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
  const cls = frameClass<DateSegmentRenderProps>(local, useContext(InputFrameContext), "segment");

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
> extends FramePartProps<E> {
  /** The inputs of a range with the separator between them. */
  children?: Content;
}

/** Holds start and end of a range in one field, and scrolls when they do not fit. */
const DateInputGroupInputContainer = framePart("inputContainer", "date-input-group-input-container");

/** Props of what stands after the date or time. */
interface DateInputGroupSuffixProps<E extends keyof JSX.IntrinsicElements = "div"> extends FramePartProps<E> {
  /** What stands after the date or time, as a rule an icon or the button that opens the calendar. */
  children?: Content;
}

/** The place after the date or time, for an icon or the button that opens the calendar. */
const DateInputGroupSuffix = framePart("suffix", "date-input-group-suffix");

export {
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
