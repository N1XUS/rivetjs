import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { useLocale } from "@rivetjs/cdk/i18n";
import { computed } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { activityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
import { modelOf } from "./model.ts";
import type { GridCell, GridMonth, GridRow } from "./model.ts";
import type { ActivityGridDaysProps } from "./types.ts";

const SLOTS = activityGridVariants();

/** What the squares need: the props of the root, and where the reader is. */
interface DaysProps extends ActivityGridDaysProps {
  /** The day the reader moved the tab stop to, `null` before that. */
  stop: () => string | null;
}

/** The squares with the names of months and weekdays, as a table for screen readers. */
export const ActivityGridDays = (props: DaysProps): JSX.Element => {
  const provided = useLocale().locale;
  const model = computed(() => modelOf(props, props.locale ?? provided));
  // The selected or the last day until the reader moves, and again when new data leaves their day out.
  const stop = computed(() => {
    const { first, last } = model();
    return [props.stop(), props.selectedDate].find((day) => day && day >= first && day <= last) ?? last;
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
            <span
              class={SLOTS.weekday()}
              role="rowheader"
              style={props.showWeekdays ? undefined : visuallyHidden}
            >
              {row().name}
            </span>
            {row().hasGap ? <span role="presentation" /> : null}
            <For each={() => row().cells} by={(cell: GridCell) => cell.key}>
              {(cell: () => GridCell) => (
                <span
                  class={SLOTS.day()}
                  role="gridcell"
                  aria-label={cell().label}
                  aria-selected={props.selectedDate === cell().key ? "true" : undefined}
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
