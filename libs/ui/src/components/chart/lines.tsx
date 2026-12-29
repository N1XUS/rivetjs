import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartVariants } from "../../../styles/src/components/chart/index.ts";
import type { DrawnLine } from "./line-paths.ts";

const SLOTS = chartVariants();

// `offset` is missing from the types of an SVG stop, so the attributes are spread.
export const STOP_TOP = { offset: "0%", "stop-color": "currentColor", "stop-opacity": "0.32" } as Record<
  string,
  string
>;
export const STOP_BOTTOM = {
  offset: "100%",
  "stop-color": "currentColor",
  "stop-opacity": "0.02",
} as Record<string, string>;

/** Draws the lines, and with `isFilled` the areas below them. Lower-case on purpose, see CLAUDE.md. */
export function renderLines(lines: DrawnLine[], isFilled: boolean): JSX.Element {
  return (
    <svg class={SLOTS.svg()} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {isFilled ? (
        <defs>
          {lines.map((line) => (
            <linearGradient id={line.gradient} x1="0" y1="0" x2="0" y2="1" style={{ color: line.color }}>
              <stop {...STOP_TOP} />
              <stop {...STOP_BOTTOM} />
            </linearGradient>
          ))}
        </defs>
      ) : null}
      {lines.map((line) => (
        <g style={{ "--chart-color": line.color }}>
          {isFilled ? <path class={SLOTS.area()} d={line.area} fill={`url(#${line.gradient})`} /> : null}
          <path
            class={SLOTS.line()}
            d={line.line}
            data-dashed={line.dashed ? "" : undefined}
            vector-effect="non-scaling-stroke"
          />
        </g>
      ))}
    </svg>
  );
}
