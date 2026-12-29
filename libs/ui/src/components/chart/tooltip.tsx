import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import type { TooltipRow } from "./prepare.ts";

const SLOTS = chartVariants();

/**
 * Draws the tooltip of one point, ours or `custom`; the styles show it on hover and focus. `anchor` is the place of the point
 * inside its slot. Lower-case on purpose, see CLAUDE.md.
 */
export function renderTooltip(
  title: string,
  rows: TooltipRow[],
  anchor?: string,
  custom?: JSX.Element,
): JSX.Element {
  if (custom != null)
    return (
      <div
        class={SLOTS.tooltip({ class: "chart__tooltip--custom" })}
        data-slot="chart-tooltip"
        aria-hidden="true"
        style={anchor ? { "--chart-anchor": anchor } : undefined}
      >
        {custom}
      </div>
    );
  return (
    <div
      class={SLOTS.tooltip()}
      data-slot="chart-tooltip"
      aria-hidden="true"
      style={anchor ? { "--chart-anchor": anchor } : undefined}
    >
      <div class={SLOTS.tooltipTitle()}>{title}</div>
      {rows.map((row) => (
        <div class={SLOTS.tooltipRow()}>
          <span class={SLOTS.swatch()} style={{ "--chart-color": row.color }} />
          <span>{row.label}</span>
          <span class={SLOTS.tooltipValue()}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}
