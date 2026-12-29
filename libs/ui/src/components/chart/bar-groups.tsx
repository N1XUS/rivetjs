import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import { sideOf } from "./place.ts";
import { nameOf, pointOf, rowsOf } from "./prepare.ts";
import type { Prepared } from "./prepare.ts";
import { renderTooltip } from "./tooltip.tsx";
import type { BarChartProps } from "./types.ts";

const SLOTS = chartVariants();

/** One bar, which has a height or a width, whichever way it grows. */
export interface Bar {
  /** Length of a bar that grows up, in percent of the plot. */
  height?: string;
  /** Length of a bar that grows sideways, in percent of the plot. */
  width?: string;
  /** CSS color of the series. */
  color: string;
}

/** Where the bars of one category stand. */
export interface BarGroupPlace {
  /** The bars in the order of the series. A missing value has an empty one, so the others keep their places. */
  bars: Bar[];
  /** Place of the tooltip in the plot, in percent from the side where the first bar or value is. */
  x: number;
  /** End of the longest bar that grows sideways, where the tooltip points. */
  anchor?: string;
  /** Room before bars that grow sideways, when the axis begins below zero. */
  inset?: string | undefined;
}

/** Draws one group of bars per category with its tooltip. Lower-case on purpose, see CLAUDE.md. */
export function renderBarGroups(
  props: BarChartProps,
  p: Prepared,
  placeOf: (i: number) => BarGroupPlace,
): JSX.Element {
  const hasTooltip = props.showTooltip !== false;
  const groups = p.rows.map((row, i) => ({
    ...placeOf(i),
    custom: props.tooltip?.(pointOf(p, row, i)),
    name: nameOf(p, row),
    title: row.label,
    rows: rowsOf(p, row),
  }));
  return (
    <div class={SLOTS.bars()}>
      {groups.map((group) => (
        <div
          class={SLOTS.barGroup()}
          data-slot="chart-slot"
          data-side={sideOf(group.x)}
          role="group"
          tabIndex={hasTooltip ? 0 : undefined}
          aria-label={group.name}
          style={{ "--chart-x": Math.round(group.x), "padding-inline-start": group.inset }}
        >
          {props.stacked === true ? (
            <div class={SLOTS.barStack()}>{renderBars(group.bars)}</div>
          ) : (
            renderBars(group.bars)
          )}
          {hasTooltip ? renderTooltip(group.title, group.rows, group.anchor, group.custom) : null}
        </div>
      ))}
    </div>
  );
}

/** Draws the bars of one category, side by side or in a stack around them. */
const renderBars = (bars: Bar[]): JSX.Element[] =>
  bars.map((bar) => (
    <span class={SLOTS.bar()} style={{ height: bar.height, width: bar.width, "--chart-color": bar.color }} />
  ));
