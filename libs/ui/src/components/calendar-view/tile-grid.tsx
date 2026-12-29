import {
  calendarTiles,
  tilesKeyDown,
  useViewPages,
  viewChanged,
  viewLabel,
} from "@rivetjs/cdk/calendar/views";
import type { CalendarHeadingFormatOptions, CalendarTile } from "@rivetjs/cdk/calendar/views";
import { computed } from "@rivetjs/reactivity";
import { clientEffect, For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CalendarViewVariants } from "../../../styles/src/components/calendar-view/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { useYearPicker } from "../calendar-year-picker/year-picker-context.ts";
import { viewSlots } from "./slots.ts";
import { CalendarMonthCell, CalendarYearCell } from "./tile-cell.tsx";
import { useViewMotion } from "./view-motion.ts";
import type { FarView } from "./view-state.ts";

/** The props that the grids of months and of years have in common. */
interface CalendarTileGridProps
  extends Omit<JSX.IntrinsicElements["div"], "children" | "class">, CalendarViewVariants {
  /** Draws the tiles. Called for each with an accessor. */
  children?: (tile: () => CalendarTile) => Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** What the grid itself needs beside the props of the app. */
interface TileGridProps extends CalendarTileGridProps {
  /** Whether it shows months or years. */
  view: FarView;
  /** How the tiles are written. */
  format?: CalendarHeadingFormatOptions | undefined;
}

/** Months or years over the days. Always in the page, and out of reach until the title leads there. */
const CalendarTileGrid = (props: TileGridProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format", "onKeyDown", "view"]);
  const state = useCalendarOrRangeState();
  const yearPicker = useYearPicker();
  const { views, calendarRef } = yearPicker;
  const { children, view } = local;
  /** Whether the calendar shows this view now. */
  const isOpen = (): boolean => views.view() === view;
  // Made when it is first shown, and kept as it was: it goes out of the picture with the months and years it had.
  let last: CalendarTile[] = [];
  const tiles = computed(() => (isOpen() ? (last = calendarTiles(state, views, view, local.format)) : last));
  useViewPages(state, views);
  useViewMotion(state, yearPicker);
  clientEffect(
    () => {
      const calendar = calendarRef();
      if (isOpen() && calendar) seatOverDays(calendar, view);
      viewChanged(state, views, calendar);
    },
    { when: "interaction" },
  );
  return (
    <div
      aria-label={viewLabel(state, view)}
      role="group"
      {...(rest as object)}
      class={composeSlotClassName(viewSlots().grid, local.class)}
      data-calendar-layer={view}
      data-open={isOpen() ? "" : undefined}
      inert={!isOpen()}
      onKeyDown={(event) => {
        (local.onKeyDown as ((event: KeyboardEvent) => void) | undefined)?.(event);
        tilesKeyDown(event, state, views);
      }}
    >
      <div class={viewSlots().tiles()} data-slot="calendar-tiles">
        <For each={tiles} by={(tile) => tile.index}>
          {(tile) => {
            if (children) return children(tile);
            return view === "months" ? (
              <CalendarMonthCell month={tile()} />
            ) : (
              <CalendarYearCell year={tile()} />
            );
          }}
        </For>
      </div>
    </div>
  );
};

/** Tells a browser that cannot anchor the layer to the days (Safari before 26) where they lie. */
const seatOverDays = (calendar: HTMLElement, view: FarView): void => {
  if (globalThis.CSS?.supports("anchor-name: --a") !== false) return;
  const layer = calendar.querySelector<HTMLElement>(`[data-calendar-layer=${view}]`);
  const days = calendar.querySelector<HTMLElement>("[role=grid]");
  if (!layer || !days) return;
  layer.style.top = `${days.offsetTop}px`;
  layer.style.height = `${days.offsetHeight}px`;
};

/** Props of the months of a year. */
export interface CalendarMonthGridProps extends CalendarTileGridProps {
  /** How a month is written. @default "short" */
  format?: CalendarHeadingFormatOptions["month"];
}

/** The months of a year, over the days. */
export const CalendarMonthGrid = (props: CalendarMonthGridProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["format"]);
  return (
    <CalendarTileGrid
      data-slot="calendar-month-grid"
      {...(rest as object)}
      format={{ month: local.format }}
      view="months"
    />
  );
};

/** Props of the page of years. */
export interface CalendarYearGridProps extends CalendarTileGridProps {
  /** How a year is written. */
  format?: Pick<CalendarHeadingFormatOptions, "year" | "era">;
}

/** Twenty years, over the days. */
export const CalendarYearGrid = (props: CalendarYearGridProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["format"]);
  return (
    <CalendarTileGrid
      data-slot="calendar-year-grid"
      {...(rest as object)}
      format={local.format}
      view="years"
    />
  );
};
