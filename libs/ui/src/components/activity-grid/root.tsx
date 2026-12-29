import { signal, untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { activityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { ActivityGridDays } from "./days.tsx";
import { cellOf, MOVE_KEYS, targetOf } from "./keys.ts";
import { ActivityGridTooltip } from "./tooltip.tsx";
import type { ActivityGridDay, ActivityGridDaysProps, ActivityGridDayState } from "./types.ts";

const SLOTS = activityGridVariants();

/** What an app passes to `ActivityGrid`: the days, and what a press and the tooltip do. */
export interface ActivityGridRootProps
  extends ActivityGridDaysProps, Omit<ElementProps<"div">, "aria-label"> {
  /** A day was pressed, or Enter or Space on it. */
  onDayPress?: (day: ActivityGridDay) => void;
  /**
   * What the tooltip shows, `null` for none. Screen readers do not get it: they have the name of the day.
   *
   * @default the name of the day
   */
  tooltip?: null | ((day: () => ActivityGridDayState) => Content);
  /** Stands below the grid, e.g. `ActivityGrid.Legend`. */
  children?: Content;
}

/** One square per day, one column per week. The server draws all of it; one set of handlers serves all days. */
export const ActivityGridRoot = (props: ActivityGridRootProps): JSX.Element => {
  portalTheme();
  const [local, others] = splitLive(props, ["children", "class", "onDayPress", "ref", "tooltip"]);
  const [days, rest] = splitLive(others, [
    "aria-label",
    "data",
    "dayLabel",
    "from",
    "locale",
    "selectedDate",
    "showWeekdays",
    "thresholds",
    "to",
  ]);
  const cell = signal<HTMLElement | null>(null);
  const stop = signal<string | null>(null);

  /** Reads the date and the plain count behind a square. */
  const dayOf = (day: HTMLElement): ActivityGridDay => {
    const date = day.dataset.date!;
    return { date, count: untrack(() => countOn(days.data, date)) };
  };
  /** Reads all that a tooltip of the app may show about a square. */
  const stateOf = (day: HTMLElement): ActivityGridDayState => ({
    ...dayOf(day),
    level: Number(day.dataset.level),
    label: day.getAttribute("aria-label")!,
  });
  /** Moves the tab stop to `day` and focuses it. */
  const focusDay = (day: HTMLElement): void => {
    // Before the focus: a row that adopts on this focus event must already read the new stop.
    stop.set(day.dataset.date!);
    day.focus();
  };

  /** Shows the tooltip for the day under a mouse or pen; a finger gets it with the focus. */
  const handlePointerOver = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") cell.set(cellOf(event.target));
  };
  /** Hides the tooltip when the mouse or pen leaves the grid. */
  const handlePointerLeave = (event: PointerEvent): void => {
    if (event.pointerType !== "touch") cell.set(null);
  };
  /** Focuses the pressed day and tells the app. */
  const handleClick = (event: MouseEvent): void => {
    const day = cellOf(event.target);
    if (!day) return;
    focusDay(day);
    local.onDayPress?.(dayOf(day));
  };
  /** Moves between days, presses the one with the focus, or hides the tooltip. */
  const handleKeyDown = (event: KeyboardEvent): void => {
    const day = cellOf(event.target);
    if (!day) return;
    if (event.key === "Escape") cell.set(null);
    if (local.onDayPress && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      if (!event.repeat) local.onDayPress(dayOf(day));
    }
    if (!MOVE_KEYS.test(event.key)) return;
    event.preventDefault();
    const target = targetOf(event, day);
    if (target?.getAttribute("role") === "gridcell") focusDay(target as HTMLElement);
  };
  return (
    <div
      data-slot="activity-grid"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.base, local.class)}
    >
      <div
        class={SLOTS.scroller()}
        data-slot="activity-grid-scroller"
        data-pressable={local.onDayPress ? "" : undefined}
        data-rk={local.onDayPress ? "Enter Space" : undefined}
        onPointerOver={handlePointerOver}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
        onFocusIn={(event) => cell.set(cellOf(event.target))}
        onFocusOut={() => cell.set(null)}
        onKeyDown={handleKeyDown}
      >
        <ActivityGridDays {...(days as ActivityGridDaysProps)} stop={stop} />
      </div>
      {local.tooltip === null ? null : (
        <ActivityGridTooltip cell={cell} content={local.tooltip} stateOf={stateOf} />
      )}
      {local.children}
    </div>
  );
};

/** Adds up the entries of one day, as the grid does for its squares. */
const countOn = (data: readonly ActivityGridDay[], date: string): number =>
  data.reduce((sum, entry) => (entry.date.slice(0, 10) === date ? sum + entry.count : sum), 0);
