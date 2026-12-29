// Ported from HeroUI v3.2.6 packages/react/src/components/calendar-year-picker/calendar-year-picker.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CalendarYearPickerVariants } from "../../../styles/src/components/calendar-year-picker/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { contentOf } from "./content-of.ts";
import { useYearGrid, yearValues } from "./grid-context.ts";
import type { CalendarYearPickerCellRenderProps } from "./grid-context.ts";
import { yearPickerSlots } from "./slots.ts";

/** Props of the years in the list. */
export interface CalendarYearPickerGridBodyProps {
  /** Draws one year of the list. @default a `YearPickerCell` */
  children?: (values: CalendarYearPickerCellRenderProps) => Content;
}

/** Draws all years of the list. */
export const CalendarYearPickerGridBody = (props: CalendarYearPickerGridBodyProps): JSX.Element => {
  const grid = useYearGrid();
  const { children } = props;
  return (
    <For each={() => grid.years()} by={(year) => year}>
      {(year) =>
        typeof children === "function" ? (
          children(yearValues(grid, year))
        ) : (
          <CalendarYearPickerCell year={untrack(year)} />
        )
      }
    </For>
  ) as JSX.Element;
};

/** Props of one year in the list. */
export interface CalendarYearPickerCellProps
  extends Omit<ButtonPrimitiveProps, "children">, CalendarYearPickerVariants {
  /** The year it stands for, as `YearPickerGridBody` gives it. */
  year: number;
  /** Words of yours, or a function that gets the state of the year. @default the year in the words of the locale */
  children?: Content | ((values: CalendarYearPickerCellRenderProps) => Content);
}

/** One year to choose. The arrow keys go from one to the next, and Tab only to the active one. */
export const CalendarYearPickerCell = (props: CalendarYearPickerCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "excludeFromTabOrder",
    "onFocus",
    "onPress",
    "year",
    "render",
  ]);
  const grid = useYearGrid();
  const { year, render } = local;
  const values = yearValues(grid, () => year);
  /** The year in the words of the locale. */
  const words = (): string => values.formattedYear;
  /** Whether Tab passes this year by. */
  const isSkipped = (): boolean =>
    local.excludeFromTabOrder ?? !(grid.isOpen() && year === grid.activeYear());
  const cls = composeTwRenderProps(local.class as never, yearPickerSlots().yearCell());
  return (
    <ButtonPrimitive
      aria-label={() => words()}
      class={cls as never}
      data-selected={(() => (values.isSelected ? "true" : undefined)) as never}
      data-slot="calendar-year-picker-year-cell"
      data-year={year}
      slot={null}
      onFocus={(event) => {
        local.onFocus?.(event);
        grid.activate(year);
      }}
      onPress={(event) => {
        local.onPress?.(event);
        grid.select(year);
      }}
      render={(attrs, state) => {
        if (render) {
          const own: Record<string, unknown> = {
            ...attrs,
            "aria-selected": () => String(values.isSelected),
            tabindex: () => (isSkipped() ? -1 : undefined),
          };
          return render(own as never, state);
        }
        return (
          <button
            {...(attrs as object)}
            aria-selected={values.isSelected ? "true" : "false"}
            tabIndex={isSkipped() ? -1 : undefined}
          />
        );
      }}
      {...(rest as object)}
    >
      {local.children === undefined ? words : contentOf(local.children, values)}
    </ButtonPrimitive>
  );
};
