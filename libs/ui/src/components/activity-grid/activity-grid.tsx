// ActivityGrid: one square per day, one column per week. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - The server prints everything: squares, levels, month names and a name for every day ("Mar 4, 2026: 3"). Dates are plain
//   calendar days (`YYYY-MM-DD`), counted in UTC, so no time zone moves a day.
// - Semantics: `role="grid"` with a row per weekday and a cell per day, so a screen reader walks it as a table.
// - Behaviour is delegated: one set of handlers on the scroller, one tooltip that reads the name of the square under the pointer
//   or the focus. One square is a tab stop; arrows move by day and week, Page Up / Page Down by four weeks, Home / End to the
//   ends of the row, with Ctrl to the first and the last day.
// - The scroller lays its content out from the end, so a narrow screen shows today without a script or a jump.
import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { createEnterAnimation, createExitAnimationState, watchExitAnimation } from "@rivetjs/cdk/animation";
import type { ExitAnimationState } from "@rivetjs/cdk/animation";
import { CalendarDate, getDayOfWeek } from "@rivetjs/cdk/date";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { Portal, PortalContext } from "@rivetjs/cdk/portal";
import { attachGlide, attachTooltipMotion, type Glide, type PanelMotionController } from "@rivetjs/cdk/panel-motion";
import { overlayPosition, type PlacementAxis, type PositionAria } from "@rivetjs/cdk/position";
import { computed, signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { activityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
import { tooltipVariants } from "../../../styles/src/components/tooltip/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

const SLOTS = activityGridVariants();
const TOOLTIP = tooltipVariants();

/** One entry of `data`. Days without an entry count 0. */
interface ActivityGridDay {
  /** Calendar day, `YYYY-MM-DD`. */
  date: string;
  count: number;
}

interface ActivityGridDaysProps {
  /** Counts per day, in any order. Entries of the same day are added up. */
  data: readonly ActivityGridDay[];
  /** First day, `YYYY-MM-DD`. @default 52 weeks before `to` */
  from?: string;
  /** Last day, `YYYY-MM-DD`. @default the last day in `data` */
  to?: string;
  /**
   * The smallest counts of levels 2, 3 and 4; any other day with a count is level 1.
   *
   * @default the quartiles of the days with a count
   */
  thresholds?: readonly [number, number, number];
  /** The name of a day: its tooltip and what a screen reader says. @default "Mar 4, 2026: 3" */
  dayLabel?: (count: number, date: string) => string;
  /** Shows the weekday names (every second one). @default false */
  showWeekdays?: boolean;
  /** Overrides the locale of the nearest `I18nProvider`: names, date format and the first day of the week. */
  locale?: string;
  /** Accessible name of the grid. @default "Activity" */
  "aria-label"?: string;
}

interface ActivityGridRootProps extends ActivityGridDaysProps, Omit<JSX.IntrinsicElements["div"], "aria-label" | "class" | "children"> {
  class?: string;
  /** Below the grid, e.g. `ActivityGrid.Legend`. */
  children?: Content;
}

const DAY = 86_400_000;
/** Day number of `YYYY-MM-DD`, counted from 1970-01-01. */
const dayOf = (date: string): number => Math.floor(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY);
const isoOf = (day: number): string => new Date(day * DAY).toISOString().slice(0, 10);

/** 0 = Sunday. */
const weekStartOf = (locale: string): number => (7 - getDayOfWeek(new CalendarDate(2024, 1, 7), locale)) % 7;

interface GridCell {
  key: string;
  label: string;
  level: number;
}

interface GridRow {
  key: number;
  name: string;
  /** The range starts after this weekday: the first column has no square here. */
  hasGap: boolean;
  cells: GridCell[];
}

interface GridMonth {
  key: string;
  name: string;
  column: number;
}

interface GridModel {
  weeks: number;
  /** Keys of the first and the last day. */
  first: string;
  last: string;
  months: GridMonth[];
  rows: GridRow[];
}

function modelOf(props: ActivityGridDaysProps, locale: string): GridModel {
  const counts = new Map<number, number>();
  let latest = -Infinity;
  for (const { date, count } of props.data) {
    const day = dayOf(date);
    counts.set(day, (counts.get(day) ?? 0) + count);
    latest = Math.max(latest, day);
  }
  const to = props.to ? dayOf(props.to) : latest;
  const from = props.from ? dayOf(props.from) : to - 364;
  if (!Number.isFinite(to) || !Number.isFinite(from) || from > to) return { weeks: 0, first: "", last: "", months: [], rows: [] };

  const active = [...counts].flatMap(([day, count]) => (day >= from && day <= to && count > 0 ? [count] : [])).sort((a, b) => a - b);
  const quartile = (share: number): number => active[Math.ceil(active.length * share) - 1] ?? 1;
  const limits = props.thresholds ?? [quartile(0.25) + 1, quartile(0.5) + 1, quartile(0.75) + 1];
  const levelOf = (count: number): number => (count <= 0 ? 0 : 1 + limits.filter((limit) => count >= limit).length);

  const intl = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat => cachedIntl(Intl.DateTimeFormat, locale, { ...options, timeZone: "UTC" });
  const dates = intl({ dateStyle: "medium" });
  const months = intl({ month: "short" });
  const weekdays = intl({ weekday: "short" });
  const numbers = cachedIntl(Intl.NumberFormat, locale, {});

  // 1970-01-01 was a Thursday.
  const first = from - ((((from + 4 - weekStartOf(locale)) % 7) + 7) % 7);
  const weeks = Math.floor((to - first) / 7) + 1;
  const model: GridModel = { weeks, first: isoOf(from), last: isoOf(to), months: [], rows: [] };
  for (let row = 0; row < 7; row++) {
    const cells: GridCell[] = [];
    for (let day = first + row; day <= to; day += 7) {
      if (day < from) continue;
      const count = counts.get(day) ?? 0;
      const date = dates.format(day * DAY);
      cells.push({
        key: isoOf(day),
        label: props.dayLabel ? props.dayLabel(count, date) : `${date}: ${numbers.format(count)}`,
        level: levelOf(count),
      });
    }
    model.rows.push({ key: row, name: weekdays.format((first + row) * DAY), hasGap: first + row < from, cells });
  }
  for (let column = 0; column < weeks; column++) {
    // A month is named above the column that holds its first day; the first column names the month it starts in.
    const start = Math.max(from, first + column * 7);
    const end = Math.min(to, first + column * 7 + 6);
    const monthStart = end - new Date(end * DAY).getUTCDate() + 1;
    if (column > 0 && monthStart < start) continue;
    const previous = model.months.at(-1);
    // Two names need three columns between them: a month that shows a few days only gives way.
    if (previous && column + 1 - previous.column < 3) model.months.pop();
    model.months.push({ key: isoOf(end).slice(0, 7), name: months.format(end * DAY), column: column + 1 });
  }
  return model;
}

/** The squares. `stop`: the day the reader moved the tab stop to. */
const ActivityGridDays = (props: ActivityGridDaysProps & { stop: () => string | null }): JSX.Element => {
  const provided = useLocale().locale;
  const model = computed(() => modelOf(props, props.locale ?? provided));
  // The last day until the reader moves, and again when new data leaves their day out.
  const stop = computed(() => {
    const { first, last } = model();
    const moved = props.stop();
    return moved !== null && moved >= first && moved <= last ? moved : last;
  });
  return (
    <div
      class={SLOTS.grid()}
      role="grid"
      aria-label={props["aria-label"] ?? "Activity"}
      aria-readonly="true"
      data-slot="activity-grid-days"
      data-weekdays={props.showWeekdays ? "true" : undefined}
      style={{ "--activity-grid-weeks": model().weeks }}
    >
      <div class={SLOTS.months()} aria-hidden="true" data-slot="activity-grid-months">
        <For each={() => model().months} by={(month: GridMonth) => month.key}>
          {(month: () => GridMonth) => (
            <span class={SLOTS.month()} style={{ "--activity-grid-column": month().column }}>
              {month().name}
            </span>
          )}
        </For>
      </div>
      <For each={() => model().rows} by={(row: GridRow) => row.key}>
        {(row: () => GridRow) => (
          <div class={SLOTS.row()} role="row">
            <span class={SLOTS.weekday()} role="rowheader" style={props.showWeekdays ? undefined : visuallyHidden}>
              {row().name}
            </span>
            {row().hasGap ? <span role="presentation" /> : null}
            <For each={() => row().cells} by={(cell: GridCell) => cell.key}>
              {(cell: () => GridCell) => (
                <span
                  class={SLOTS.day()}
                  role="gridcell"
                  aria-label={cell().label}
                  data-date={cell().key}
                  data-level={cell().level}
                  tabIndex={stop() === cell().key ? 0 : -1}
                />
              )}
            </For>
          </div>
        )}
      </For>
    </div>
  );
};

const cellOf = (target: EventTarget | null): HTMLElement | null => (target as Element | null)?.closest?.<HTMLElement>("[role=gridcell]") ?? null;

/** The square a key leads to from `cell`. Every row has the same columns, so a column is an index. */
function targetOf(event: KeyboardEvent, cell: HTMLElement): Element | null | undefined {
  const row = cell.parentElement!;
  const column = [...row.children].indexOf(cell);
  const isRtl = getComputedStyle(cell).direction === "rtl";
  const grid = row.parentElement!;
  const weeks = (count: number): Element | null | undefined => {
    const cells = row.querySelectorAll("[role=gridcell]");
    return cells[Math.max(0, Math.min(cells.length - 1, [...cells].indexOf(cell) + count))];
  };
  const all = (): HTMLElement[] => [...grid.querySelectorAll<HTMLElement>("[role=gridcell]")].sort((a, b) => (a.dataset.date! < b.dataset.date! ? -1 : 1));
  switch (event.key) {
    case "ArrowUp":
      return row.previousElementSibling?.children[column];
    case "ArrowDown":
      return row.nextElementSibling?.children[column];
    case "ArrowLeft":
      return weeks(isRtl ? 1 : -1);
    case "ArrowRight":
      return weeks(isRtl ? -1 : 1);
    case "PageUp":
      return weeks(-4);
    case "PageDown":
      return weeks(4);
    case "Home":
      return event.ctrlKey || event.metaKey ? all()[0] : weeks(-Infinity);
    case "End":
      return event.ctrlKey || event.metaKey ? all().at(-1) : weeks(Infinity);
  }
  return undefined;
}

const KEYS = /^(Arrow(Up|Down|Left|Right)|Page(Up|Down)|Home|End)$/;

const ActivityGridRoot = (props: ActivityGridRootProps): JSX.Element => {
  portalTheme();
  const [local, others] = splitLive(props, ["children", "class"]);
  const [days, rest] = splitLive(others, ["aria-label", "data", "dayLabel", "from", "locale", "showWeekdays", "thresholds", "to"]);
  const cell = signal<HTMLElement | null>(null);
  const stop = signal<string | null>(null);
  /** Moves the tab stop to `day` and focuses it. */
  const focusDay = (day: HTMLElement): void => {
    // Before the focus: a row that adopts on this focus event must already read the new stop.
    stop.set(day.dataset.date!);
    day.focus();
  };
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.base, local.class)} data-slot="activity-grid">
      <div
        class={SLOTS.scroller()}
        data-slot="activity-grid-scroller"
        onPointerOver={(event) => {
          if (event.pointerType !== "touch") cell.set(cellOf(event.target));
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") cell.set(null);
        }}
        onClick={(event) => {
          const day = cellOf(event.target);
          if (day) focusDay(day);
        }}
        onFocusIn={(event) => cell.set(cellOf(event.target))}
        onFocusOut={() => cell.set(null)}
        onKeyDown={(event) => {
          const day = cellOf(event.target);
          if (!day) return;
          if (event.key === "Escape") cell.set(null);
          if (!KEYS.test(event.key)) return;
          event.preventDefault();
          const target = targetOf(event, day);
          if (target?.getAttribute("role") === "gridcell") focusDay(target as HTMLElement);
        }}
      >
        <ActivityGridDays {...(days as ActivityGridDaysProps)} stop={stop} />
      </div>
      <ActivityGridTooltip cell={cell} />
      {local.children}
    </div>
  );
};

/** One tooltip for all days: it opens and closes as `Tooltip` does and glides from square to square. It is hidden from screen readers: the square under it already has this name. */
const ActivityGridTooltip = (props: { cell: () => HTMLElement | null }): JSX.Element => {
  const cell = props.cell;
  const exit = createExitAnimationState(() => cell() !== null);
  const mount = useContext(PortalContext);
  return (
    <Show when={() => cell() !== null || exit.isExiting()}>
      {() => (
        <Portal mount={mount}>
          <ActivityGridTooltipBox cell={cell} exit={exit} />
        </Portal>
      )}
    </Show>
  );
};

const ActivityGridTooltipBox = (props: { cell: () => HTMLElement | null; exit: ExitAnimationState }): JSX.Element => {
  const { cell, exit } = props;
  const element = createRef<HTMLDivElement>();
  const text = signal(untrack(() => cell()?.getAttribute("aria-label") ?? ""));
  const side = signal<PlacementAxis | null>(null);
  let motion: PanelMotionController | undefined;
  let glide: Glide | undefined;
  let isClosing = false;
  watchExitAnimation(element, exit, () => {
    isClosing = true;
    return motion?.close();
  });
  const isEntering = createEnterAnimation(
    element,
    () => side() !== null,
    () => motion?.open(),
  );
  clientEffect(() => {
    const panel = element();
    if (!panel) return;
    motion = attachTooltipMotion(panel, {
      anchor: () => untrack(cell)?.getBoundingClientRect() ?? null,
      trigger: () => untrack(cell),
      placement: () => untrack(side),
    });
    return () => {
      motion?.destroy();
      glide?.destroy();
    };
  });
  clientEffect(() => {
    const target = cell();
    const overlay = element();
    // Closed: the words and the place stay while it fades out.
    if (!target || !overlay) return;
    text.set(target.getAttribute("aria-label") ?? "");
    let position: PositionAria | undefined;
    const place = (): void => {
      // Set before it is measured; the binding writes the same text later.
      overlay.textContent = untrack(text);
      position = untrack(() => overlayPosition({ target: () => target, overlay: () => overlay, placement: "top", offset: 6 }));
    };
    if (glide) glide.move(place);
    else {
      place();
      glide = attachGlide(overlay);
    }
    side.set(untrack(position!.placement));
    // Back on a square while it was going.
    if (isClosing) void motion?.open();
    isClosing = false;
    return () => position?.dispose();
  });
  return (
    <div
      ref={element}
      class={`${TOOLTIP.base()} ${SLOTS.tooltip()}`}
      aria-hidden="true"
      data-entering={isEntering() ? "true" : undefined}
      data-exiting={exit.isExiting() ? "true" : undefined}
      data-motion=""
      data-placement={side() ?? undefined}
      data-slot="activity-grid-tooltip"
    >
      {text()}
    </div>
  );
};

interface ActivityGridLegendProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Beside the palest square. @default "Less" */
  less?: Content;
  /** Beside the strongest square. @default "More" */
  more?: Content;
  class?: string;
  /** Before the scale, e.g. the total of the year. */
  children?: Content;
}

/** The scale from "less" to "more". */
const ActivityGridLegend = (props: ActivityGridLegendProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "less", "more"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.legend, local.class)} data-slot="activity-grid-legend">
      {local.children}
      <span class={SLOTS.scale()} data-slot="activity-grid-scale">
        <span>{local.less ?? "Less"}</span>
        <span class={SLOTS.swatches()} aria-hidden="true">
          <span class={SLOTS.day()} data-level="0" />
          <span class={SLOTS.day()} data-level="1" />
          <span class={SLOTS.day()} data-level="2" />
          <span class={SLOTS.day()} data-level="3" />
          <span class={SLOTS.day()} data-level="4" />
        </span>
        <span>{local.more ?? "More"}</span>
      </span>
    </div>
  );
};

export { ActivityGridLegend, ActivityGridRoot };
export type { ActivityGridDay, ActivityGridLegendProps, ActivityGridRootProps };
