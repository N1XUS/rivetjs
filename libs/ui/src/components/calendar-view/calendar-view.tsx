// Days, months, years: the title of a calendar as the way out, months and years as the way back in. For Calendar and RangeCalendar. And the
// handle of a calendar that opens from a week to its month.
// What the views show and do: `@rivetjs/cdk/calendar/views`. How the picture moves: `./calendar-view-motion.ts`, asked for by the first pointer
// or key event in the calendar.
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { calendarHeadingProps } from "@rivetjs/cdk/calendar/behaviour";
import {
  calendarTiles,
  chooseTile,
  isTileActive,
  isTileCurrent,
  isTileDisabled,
  isTileSelected,
  keepWeek,
  showView,
  tilesKeyDown,
  useViewPages,
  viewChanged,
  viewLabel,
  viewTitle,
} from "@rivetjs/cdk/calendar/views";
import type { CalendarHeadingFormatOptions, CalendarTile, CalendarView } from "@rivetjs/cdk/calendar/views";
import type { CalendarDate } from "@rivetjs/cdk/date";
import { isCalendarDisabled } from "@rivetjs/cdk/state/calendar";
import type { AnyCalendarState } from "@rivetjs/cdk/state/calendar";
import { Icon } from "@rivetjs/kit/icon";
import { computed, onCleanup, untrack } from "@rivetjs/reactivity";
import { For, clientEffect, ref } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronRight } from "lucide";

import { calendarViewVariants } from "../../../styles/src/components/calendar-view/index.ts";
import type { CalendarViewVariants } from "../../../styles/src/components/calendar-view/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { renderChildren, renderClass, splitLive } from "../../utils/live.tsx";
import { useCalendarOrRangeState } from "../calendar-year-picker/use-calendar-state.ts";
import { useYearPicker } from "../calendar-year-picker/year-picker-context.ts";
import { moveOpening, moveViews } from "./calendar-view-motion.ts";

type Slots = ReturnType<typeof calendarViewVariants>;
let SLOTS: Slots | undefined;
const slotsOf = (): Slots => (SLOTS ??= calendarViewVariants());
type Far = Exclude<CalendarView, "days">;

/* -------------------------------------------------------------------------------------------------
 * State for custom content
 * -----------------------------------------------------------------------------------------------*/
interface CalendarViewState {
  /** What the calendar shows. Reads. */
  view: () => CalendarView;
  setView: (view: CalendarView) => void;
  /** The words of the title: month and year, the year, the first and the last year. Reads. */
  title: () => string;
}

/** What a calendar shows, for a part of your own inside `Calendar` or `RangeCalendar`. */
function useCalendarView(): CalendarViewState {
  const state = useCalendarOrRangeState();
  const { views } = useYearPicker();
  return { view: () => views.view(), setView: (view) => showView(state, views, view), title: () => viewTitle(state, views) };
}

/* -------------------------------------------------------------------------------------------------
 * CalendarViewTrigger
 * -----------------------------------------------------------------------------------------------*/
interface CalendarViewTriggerRenderProps extends CalendarViewState {
  /** Our title and arrow. */
  defaultChildren: () => Content;
}
interface CalendarViewTriggerProps extends Omit<ButtonPrimitiveProps, "children">, CalendarViewVariants {
  /** How the title is written. */
  format?: CalendarHeadingFormatOptions;
  children?: Content | ((values: CalendarViewTriggerRenderProps) => Content);
}

/** The title of a calendar as a button: from the days to the months of the year, from there to the years. */
const CalendarViewTrigger = (props: CalendarViewTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format", "isDisabled", "onPress"]);
  const state = useCalendarOrRangeState();
  const context = useYearPicker();
  const { views } = context;
  const title = () => viewTitle(state, views, local.format);
  const cls = composeTwRenderProps(local.class as never, slotsOf().trigger());
  const values: CalendarViewTriggerRenderProps = {
    view: () => views.view(),
    setView: (view) => showView(state, views, view),
    title,
    defaultChildren: () => (
      <>
        <span class={slotsOf().title()} data-slot="calendar-view-title">
          {title()}
        </span>
        <span aria-hidden="true" class={slotsOf().indicator()} data-slot="calendar-view-indicator">
          <Icon icon={ChevronRight} height="1em" width="1em" />
        </span>
      </>
    ),
  };

  return (
    <ButtonPrimitive
      aria-label={() =>
        `${views.view() === "days" ? calendarHeadingProps({}, state) : title()}, ${viewLabel(state, views.view() === "days" ? "months" : "years")}`
      }
      class={(typeof cls === "function" ? (v: ButtonRenderProps) => renderClass(cls, v) : cls) as never}
      data-slot="calendar-view-trigger"
      isDisabled={(() => local.isDisabled === true || views.view() === "years" || isCalendarDisabled(state)) as never}
      slot={null}
      {...(rest as object)}
      onPress={(event) => {
        local.onPress?.(event);
        const view = untrack(views.view);
        // A week opens to its month first.
        const { expansion } = context;
        if (view === "days" && expansion && !untrack(expansion.isExpanded)) return expansion.setExpanded(true);
        showView(state, views, view === "days" ? "months" : "years");
      }}
    >
      {local.children === undefined ? values.defaultChildren() : renderChildren(local.children, values)}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * CalendarMonthGrid, CalendarYearGrid
 * -----------------------------------------------------------------------------------------------*/
interface CalendarTileGridProps extends Omit<JSX.IntrinsicElements["div"], "children" | "class">, CalendarViewVariants {
  /** Draws the tiles. Called for each with an accessor. */
  children?: (tile: () => CalendarTile) => Content;
  class?: string;
}
interface CalendarMonthGridProps extends CalendarTileGridProps {
  /** How a month is written. @default "short" */
  format?: CalendarHeadingFormatOptions["month"];
}
interface CalendarYearGridProps extends CalendarTileGridProps {
  /** How a year is written. */
  format?: Pick<CalendarHeadingFormatOptions, "year" | "era">;
}

/** A browser that cannot anchor the layer to the days (Safari before 26) is told where they lie. */
const seatLayer = (root: HTMLElement, view: Far): void => {
  if (globalThis.CSS?.supports("anchor-name: --a") !== false) return;
  const layer = root.querySelector<HTMLElement>(`[data-calendar-layer=${view}]`);
  const days = root.querySelector<HTMLElement>("[role=grid]");
  if (!layer || !days) return;
  layer.style.top = `${days.offsetTop}px`;
  layer.style.height = `${days.offsetHeight}px`;
};

const CalendarTileGrid = (props: CalendarTileGridProps & { view: Far; format?: CalendarHeadingFormatOptions }): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format", "onKeyDown", "view"]);
  const state = useCalendarOrRangeState();
  const { views, calendarRef, isAnimated } = useYearPicker();
  const view = local.view;
  const isOpen = () => views.view() === view;
  // Made when it is first shown, and kept as it was: it goes out of the picture with the months and years it had.
  let last: CalendarTile[] = [];
  const tiles = computed(() => (isOpen() ? (last = calendarTiles(state, views, view, local.format)) : last));
  const children = local.children;
  useViewPages(state, views);
  if (typeof document !== "undefined") {
    const options = {
      get isDisabled() {
        return !untrack(isAnimated);
      },
    };
    onCleanup(moveViews(state, views, options));
  }
  clientEffect(
    () => {
      const root = calendarRef();
      if (isOpen() && root) seatLayer(root, view);
      viewChanged(state, views, root);
    },
    { when: "interaction" },
  );

  return (
    <div
      aria-label={viewLabel(state, view)}
      role="group"
      {...(rest as object)}
      class={composeSlotClassName(slotsOf().grid, local.class)}
      data-calendar-layer={view}
      data-open={isOpen() ? "" : undefined}
      inert={!isOpen()}
      onKeyDown={(event) => {
        (local.onKeyDown as ((event: KeyboardEvent) => void) | undefined)?.(event);
        tilesKeyDown(event, state, views);
      }}
    >
      <div class={slotsOf().tiles()} data-slot="calendar-tiles">
        <For each={tiles} by={(tile) => tile.index}>
          {(tile) => (children ? children(tile) : view === "months" ? <CalendarMonthCell month={tile()} /> : <CalendarYearCell year={tile()} />)}
        </For>
      </div>
    </div>
  );
};

/** The months of a year, over the days. */
const CalendarMonthGrid = (props: CalendarMonthGridProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["format"]);
  return <CalendarTileGrid data-slot="calendar-month-grid" {...(rest as object)} format={{ month: local.format }} view="months" />;
};
/** Twenty years, over the days. */
const CalendarYearGrid = (props: CalendarYearGridProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["format"]);
  return <CalendarTileGrid data-slot="calendar-year-grid" {...(rest as object)} format={local.format} view="years" />;
};

/* -------------------------------------------------------------------------------------------------
 * CalendarMonthCell, CalendarYearCell
 * -----------------------------------------------------------------------------------------------*/
interface CalendarTileRenderProps {
  date: () => CalendarDate;
  /** `Jan`, `2026`, in the words of the locale. */
  formatted: () => string;
  /** The days are in it. */
  isSelected: () => boolean;
  /** Today is in it. */
  isCurrent: () => boolean;
  isDisabled: () => boolean;
  /** Goes there. */
  select: () => void;
  /** What we write into it. */
  defaultChildren: () => Content;
}
interface CalendarTileCellProps extends Omit<ButtonPrimitiveProps, "children">, CalendarViewVariants {
  children?: Content | ((values: CalendarTileRenderProps) => Content);
}
interface CalendarMonthCellProps extends CalendarTileCellProps {
  month: CalendarTile;
}
interface CalendarYearCellProps extends CalendarTileCellProps {
  year: CalendarTile;
}

const CalendarTileCell = (props: CalendarTileCellProps & { tile: CalendarTile; view: Far }): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onPress", "render", "tile", "view"]);
  const state = useCalendarOrRangeState();
  const { views } = useYearPicker();
  const view = local.view;
  const date = () => local.tile.date;
  const isSelected = () => isTileSelected(state, view, date());
  const isCurrent = () => isTileCurrent(state, view, date());
  const isDisabled = () => local.isDisabled === true || isTileDisabled(state, view, date());
  const isActive = () => isTileActive(state, views, view, date());
  const select = () => chooseTile(state, views, view, untrack(date));
  const values: CalendarTileRenderProps = {
    date,
    formatted: () => local.tile.formatted,
    isSelected,
    isCurrent,
    isDisabled,
    select,
    defaultChildren: () => (() => local.tile.formatted) as unknown as Content,
  };
  const cls = composeTwRenderProps(local.class as never, slotsOf().tile());
  const userRender = local.render;

  return (
    <ButtonPrimitive
      aria-label={() => local.tile.label}
      class={(typeof cls === "function" ? (v: ButtonRenderProps) => renderClass(cls, v) : cls) as never}
      isDisabled={isDisabled as never}
      slot={null}
      {...(rest as object)}
      onPress={(event) => {
        local.onPress?.(event);
        select();
      }}
      render={(attrs, renderProps) => {
        const own = {
          ...attrs,
          "aria-current": () => (isCurrent() ? "date" : undefined),
          "aria-pressed": () => (isSelected() ? "true" : "false"),
          "data-calendar-tile": "",
          "data-current": () => (isCurrent() ? "true" : undefined),
          "data-selected": () => (isSelected() ? "true" : undefined),
          tabIndex: () => (isActive() ? 0 : -1),
        };
        return userRender ? userRender(own as never, renderProps) : <button {...(own as object)} />;
      }}
    >
      {local.children === undefined ? values.defaultChildren() : renderChildren(local.children, values)}
    </ButtonPrimitive>
  );
};
/** A month to choose. */
const CalendarMonthCell = (props: CalendarMonthCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["month"]);
  return <CalendarTileCell data-slot="calendar-month-cell" {...(rest as object)} tile={local.month} view="months" />;
};
/** A year to choose. */
const CalendarYearCell = (props: CalendarYearCellProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["year"]);
  return <CalendarTileCell data-slot="calendar-year-cell" {...(rest as object)} tile={local.year} view="years" />;
};

/* -------------------------------------------------------------------------------------------------
 * CalendarExpandTrigger
 * -----------------------------------------------------------------------------------------------*/
interface CalendarExpandTriggerRenderProps {
  /** Reads. */
  isExpanded: () => boolean;
  setExpanded: (isExpanded: boolean) => void;
  /** Our handle. */
  defaultChildren: () => Content;
}
interface CalendarExpandTriggerProps extends Omit<ButtonPrimitiveProps, "children">, CalendarViewVariants {
  children?: Content | ((values: CalendarExpandTriggerRenderProps) => Content);
}

/** The handle under a week: pressed or pulled it opens the month, and closes it again. */
const CalendarExpandTrigger = (props: CalendarExpandTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const state = useCalendarOrRangeState();
  const { expansion, isAnimated } = useYearPicker();
  if (!expansion) throw new Error("Calendar.ExpandTrigger needs a Calendar with `defaultExpanded`, `isExpanded` or `onExpandedChange`.");
  const { isExpanded, setExpanded, isHeld } = expansion;
  const handle = ref<HTMLButtonElement>();
  const cls = composeTwRenderProps(local.class as never, slotsOf().expandTrigger());
  const values: CalendarExpandTriggerRenderProps = {
    isExpanded,
    setExpanded,
    defaultChildren: () => <span class={slotsOf().handle()} data-slot="calendar-expand-handle" />,
  };
  let was = untrack(isExpanded);
  let change: (() => void) | undefined;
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
        hold: (is) => isHeld.set(is),
      });
      change = opening.change;
      onCleanup(opening.destroy);
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      const is = isExpanded();
      if (is === was) return;
      was = is;
      if (!is) keepWeek(state);
      // The weeks are in the page by then.
      queueMicrotask(() => change?.());
    },
    { when: "interaction" },
  );

  return (
    <ButtonPrimitive
      aria-expanded={() => isExpanded()}
      aria-label={viewLabel(state, "months")}
      class={(typeof cls === "function" ? (v: ButtonRenderProps) => renderClass(cls, v) : cls) as never}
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

export { CalendarExpandTrigger, CalendarMonthCell, CalendarMonthGrid, CalendarViewTrigger, CalendarYearCell, CalendarYearGrid, useCalendarView };
export type {
  CalendarExpandTriggerProps,
  CalendarExpandTriggerRenderProps,
  CalendarMonthCellProps,
  CalendarMonthGridProps,
  CalendarTileRenderProps,
  CalendarView,
  CalendarViewState,
  CalendarViewTriggerProps,
  CalendarViewTriggerRenderProps,
  CalendarYearCellProps,
  CalendarYearGridProps,
};
