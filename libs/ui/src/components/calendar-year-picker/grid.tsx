// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/calendar-year-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CalendarYearPickerVariants } from "../../../styles/src/components/calendar-year-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useViewMotion } from "../calendar-view/view-motion.ts";
import { createGridActions } from "./grid-actions.ts";
import type { YearGridParts } from "./grid-actions.ts";
import { YearGridContext } from "./grid-context.ts";
import type { YearGridContextValue } from "./grid-context.ts";
import { followOpening } from "./grid-opening.ts";
import { yearPickerSlots } from "./slots.ts";
import { useCalendarOrRangeState } from "./use-calendar-state.ts";
import { useYearPicker } from "./year-picker-context.ts";
import { createYears } from "./years.ts";
import type { YearsProps } from "./years.ts";

/** Props of the list of years. */
export interface CalendarYearPickerGridProps<E extends keyof JSX.IntrinsicElements = "div">
  extends DOMRenderProps<E, undefined>, CalendarYearPickerVariants, YearsProps {
  /** The years, as `YearPickerGridBody` draws them. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The props of the list as the element takes them. */
type GridElementProps = CalendarYearPickerGridProps &
  Omit<JSX.IntrinsicElements["div"], "children" | "class">;

/** A list of years over the days of a calendar. It is always in the page, and hidden until the title opens it. */
export const CalendarYearPickerGrid = <E extends keyof JSX.IntrinsicElements = "div">(
  props: CalendarYearPickerGridProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as GridElementProps, [
    "children",
    "class",
    "format",
    "onKeyDown",
    "visibleYears",
    "render",
  ]);
  const yearPicker = useYearPicker();
  const { isOpen } = yearPicker;
  const state = useCalendarOrRangeState();
  const grid = ref<HTMLDivElement>();
  const years = createYears(state, local);
  const activeYear = signal(untrack(years.focused));
  const parts: YearGridParts = { yearPicker, years, activeYear, grid: () => grid() };
  const { select, keyDown } = createGridActions(parts);

  const onOpening = followOpening(state, parts);
  useViewMotion(state, yearPicker);
  // Open in the markup of the server: the list has to find its place before anybody touches it.
  if (untrack(isOpen)) clientEffect(onOpening, { when: "load" });
  else clientEffect(onOpening, { when: "interaction" });

  /** Lets the app handle a key first. One it has prevented does nothing here. */
  const handleKeyDown = (event: KeyboardEvent): void => {
    (local.onKeyDown as ((event: KeyboardEvent) => void) | undefined)?.(event);
    if (!event.defaultPrevented) keyDown(event);
  };
  const context: YearGridContextValue = {
    years: years.list,
    isOpen: () => isOpen(),
    focusedYear: years.focused,
    activeYear: () => {
      // The years move on when one is chosen. When the active one is no longer among them, Tab goes to the first.
      const list = years.list();
      const active = activeYear();
      return list.length && !list.includes(active) ? list[0]! : active;
    },
    format: years.format,
    select,
    activate: (year) => activeYear.set(year),
  };
  /** Our class and the one of the app. */
  const cls = () => composeSlotClassName(yearPickerSlots().yearGrid, local.class);
  /** The list, in a function: JSX makes its elements at once, and the years need the provider around them. */
  const content = () =>
    local.render ? (
      <dom.div
        ref={grid}
        aria-hidden={() => String(!isOpen())}
        aria-label={() => years.label()}
        class={cls()}
        data-open={() => (isOpen() ? "true" : undefined)}
        data-calendar-layer="list"
        data-slot="calendar-year-picker-grid"
        role="listbox"
        tabIndex={-1}
        onKeyDown={(event: KeyboardEvent) => handleKeyDown(event)}
        render={local.render as never}
        {...(rest as object)}
      >
        {local.children}
      </dom.div>
    ) : (
      <div
        ref={grid}
        aria-hidden={String(!isOpen())}
        aria-label={years.label()}
        class={cls()}
        data-open={isOpen() ? "true" : undefined}
        data-calendar-layer="list"
        data-slot="calendar-year-picker-grid"
        role="listbox"
        tabIndex={-1}
        onKeyDown={(event) => handleKeyDown(event)}
        {...(rest as object)}
      >
        {local.children}
      </div>
    );
  return (
    <Provider token={YearGridContext} value={context}>
      {content()}
    </Provider>
  );
};
