import { FIELD } from "@rivetjs/cdk/cashflow-line";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { useCashflow } from "./context.ts";

const SLOTS = cashflowLineVariants();

/** The line: quiet up to today, strong after it, and red with its area below zero. */
export const CashflowLineDrawing = (): JSX.Element => {
  const { first, month } = useCashflow("CashflowLine.Field");
  const { axis } = month;
  /** Cuts out what is above zero between two places. The room of 50 px on top is for a line that swings. */
  const above = (x: number, width: number) => ({
    x,
    y: -50,
    width,
    height: first.zero + 50,
    viewBox: `${x} -50 ${width} ${first.zero + 50}`,
  });
  return (
    <svg
      aria-hidden="true"
      class={SLOTS.drawing()}
      preserveAspectRatio="none"
      viewBox={`0 0 ${axis().width} ${FIELD.height}`}
    >
      <svg {...above(0, axis().past)} data-cashflow-above="">
        <path class={SLOTS.past()} d={first.line} data-cashflow-line-path="" />
      </svg>
      <svg {...above(axis().past, axis().width - axis().past)} data-cashflow-above="">
        <path class={SLOTS.line()} d={first.line} data-cashflow-line-path="" />
      </svg>
      <svg
        data-cashflow-below=""
        height={FIELD.height - first.zero}
        viewBox={`0 ${first.zero} ${axis().width} ${FIELD.height - first.zero}`}
        width={axis().width}
        x={0}
        y={first.zero}
      >
        <path class={SLOTS.hole()} d={first.area} data-cashflow-area="" />
        <path class={SLOTS.under()} d={first.line} data-cashflow-line-path="" />
      </svg>
    </svg>
  );
};
