import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { keepWeek, viewLabel } from "@rivetjs/cdk/calendar/views";
import { isCalendarDisabled } from "@rivetjs/cdk/state/calendar";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CalendarViewVariants } from "../../../styles/src/components/calendar-view/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { useYearPicker } from "../calendar-year-picker/year-picker-context.ts";
import { moveOpening } from "./opening-motion.ts";
import { viewSlots } from "./slots.ts";

/** What a function child of the handle can read and do. */
export interface CalendarExpandTriggerRenderProps {
  /** Whether the whole month is shown. Reads. */
  isExpanded: () => boolean;
  /** Opens the week to its month, or closes it again. */
  setExpanded: (isExpanded: boolean) => void;
  /** The short bar that we draw. */
  defaultChildren: () => Content;
}

/** Props of the handle under a week. */
export interface CalendarExpandTriggerProps
  extends Omit<ButtonPrimitiveProps, "children">, CalendarViewVariants {
  /** A handle of yours, or a function that gets its state. @default a short bar */
  children?: Content | ((values: CalendarExpandTriggerRenderProps) => Content);
}

/** The handle under a week: pressed or pulled it opens the month, and closes it again. */
export const CalendarExpandTrigger = (props: CalendarExpandTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const state = useCalendarOrRangeState();
  const { expansion, isAnimated } = useYearPicker();
  if (!expansion) {
    throw new Error(
      "Calendar.ExpandTrigger needs a Calendar with `defaultExpanded`, `isExpanded` or `onExpandedChange`.",
    );
  }
  const { isExpanded, setExpanded, isHeld } = expansion;
  const handle = ref<HTMLButtonElement>();
  const values: CalendarExpandTriggerRenderProps = {
    isExpanded,
    setExpanded,
    defaultChildren: () => <span class={viewSlots().handle()} data-slot="calendar-expand-handle" />,
  };
  /** Moves the weeks to where they belong now. Missing until the first effect has run. */
  let moveWeeks: (() => void) | undefined;
  clientEffect(
    () => {
      const element = handle();
      if (!element) return;
      const opening = moveOpening(state, element, {
        get isDisabled() {
          return !untrack(isAnimated);
        },
        isExpanded: () => untrack(isExpanded),
        setExpanded,
        hold: (isOnItsWay) => isHeld.set(isOnItsWay),
      });
      moveWeeks = opening.change;
      onCleanup(opening.destroy);
    },
    { when: "interaction" },
  );
  let wasExpanded = untrack(isExpanded);
  clientEffect(
    () => {
      const isOpen = isExpanded();
      if (isOpen === wasExpanded) return;
      wasExpanded = isOpen;
      if (!isOpen) keepWeek(state);
      // The weeks are in the page by then.
      queueMicrotask(() => moveWeeks?.());
    },
    { when: "interaction" },
  );
  const cls = composeTwRenderProps(local.class as never, viewSlots().expandTrigger());
  return (
    <ButtonPrimitive
      aria-expanded={() => isExpanded()}
      aria-label={viewLabel(state, "months")}
      class={cls as never}
      data-calendar-handle=""
      data-slot="calendar-expand-trigger"
      isDisabled={(() => isCalendarDisabled(state)) as never}
      slot={null}
      {...(rest as object)}
      ref={handle}
      onPress={(event) => {
        local.onPress?.(event);
        setExpanded(!untrack(isExpanded));
      }}
    >
      {local.children === undefined ? values.defaultChildren() : renderChildren(local.children, values)}
    </ButtonPrimitive>
  );
};
