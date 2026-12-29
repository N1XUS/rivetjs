import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import {
  chooseTile,
  isTileActive,
  isTileCurrent,
  isTileDisabled,
  isTileSelected,
} from "@rivetjs/cdk/calendar/views";
import type { CalendarTile } from "@rivetjs/cdk/calendar/views";
import type { CalendarDate } from "@rivetjs/cdk/date";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CalendarViewVariants } from "../../../styles/src/components/calendar-view/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { useYearPicker } from "../calendar-year-picker/year-picker-context.ts";
import { viewSlots } from "./slots.ts";
import type { FarView } from "./view-state.ts";

/** What a function child of a month or a year can read and do. */
export interface CalendarTileRenderProps {
  /** The date that is chosen with it. Reads. */
  date: () => CalendarDate;
  /** `Jan`, `2026`, in the words of the locale. */
  formatted: () => string;
  /** Whether the days of the calendar are in it. Reads. */
  isSelected: () => boolean;
  /** Whether today is in it. Reads. */
  isCurrent: () => boolean;
  /** Whether nothing in it can be chosen. Reads. */
  isDisabled: () => boolean;
  /** Takes the calendar there and shows its next closer view. */
  select: () => void;
  /** Its name, as we write it. */
  defaultChildren: () => Content;
}

/** The props that months and years have in common. */
interface CalendarTileCellProps extends Omit<ButtonPrimitiveProps, "children">, CalendarViewVariants {
  /** Words of yours, or a function that gets the state of the tile. @default its name in the words of the locale */
  children?: Content | ((values: CalendarTileRenderProps) => Content);
}

/** What the tile itself needs beside the props of the app. */
interface TileProps extends CalendarTileCellProps {
  /** The month or the year, as the grid gives it. */
  tile: CalendarTile;
  /** Whether it is one of the months or one of the years. */
  view: FarView;
}

/** A month or a year as a button. The arrow keys go from one to the next, and Tab only to the active one. */
const CalendarTileCell = (props: TileProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isDisabled",
    "onPress",
    "render",
    "tile",
    "view",
  ]);
  const state = useCalendarOrRangeState();
  const { views } = useYearPicker();
  const { render, view } = local;
  /** The date that is chosen with this tile. */
  const date = (): CalendarDate => local.tile.date;
  /** Whether nothing in it can be chosen, or the app says so. */
  const isDisabled = (): boolean => local.isDisabled === true || isTileDisabled(state, view, date());
  const values: CalendarTileRenderProps = {
    date,
    formatted: () => local.tile.formatted,
    isSelected: () => isTileSelected(state, view, date()),
    isCurrent: () => isTileCurrent(state, view, date()),
    isDisabled,
    select: () => chooseTile(state, views, view, untrack(date)),
    defaultChildren: () => (() => local.tile.formatted) as unknown as Content,
  };
  const cls = composeTwRenderProps(local.class as never, viewSlots().tile());
  return (
    <ButtonPrimitive
      aria-label={() => local.tile.label}
      class={cls as never}
      isDisabled={isDisabled as never}
      slot={null}
      {...(rest as object)}
      onPress={(event) => {
        local.onPress?.(event);
        values.select();
      }}
      render={(attrs, buttonState) => {
        const own: Record<string, unknown> = {
          ...attrs,
          "aria-current": () => (values.isCurrent() ? "date" : undefined),
          "aria-pressed": () => (values.isSelected() ? "true" : "false"),
          "data-calendar-tile": "",
          "data-current": () => (values.isCurrent() ? "true" : undefined),
          "data-selected": () => (values.isSelected() ? "true" : undefined),
          tabIndex: () => (isTileActive(state, views, view, date()) ? 0 : -1),
        };
        return render ? render(own as never, buttonState) : <button {...(own as object)} />;
      }}
    >
      {local.children === undefined ? values.defaultChildren() : renderChildren(local.children, values)}
    </ButtonPrimitive>
  );
};

/** Props of one month among the tiles. */
export interface CalendarMonthCellProps extends CalendarTileCellProps {
  /** The month it stands for, as `MonthGrid` gives it. */
  month: CalendarTile;
}

/** One month to choose, which leads to its days. */
export const CalendarMonthCell = (props: CalendarMonthCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["month"]);
  return (
    <CalendarTileCell
      data-slot="calendar-month-cell"
      {...(rest as object)}
      tile={local.month}
      view="months"
    />
  );
};

/** Props of one year among the tiles. */
export interface CalendarYearCellProps extends CalendarTileCellProps {
  /** The year it stands for, as `YearGrid` gives it. */
  year: CalendarTile;
}

/** One year to choose, which leads to its months. */
export const CalendarYearCell = (props: CalendarYearCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["year"]);
  return (
    <CalendarTileCell data-slot="calendar-year-cell" {...(rest as object)} tile={local.year} view="years" />
  );
};
