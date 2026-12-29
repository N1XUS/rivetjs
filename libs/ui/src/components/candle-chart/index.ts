import { CandleChartBody } from "./body.tsx";
import type { CandleChartBodyProps } from "./body.tsx";
import { CandleChartHead, CandleChartNote, CandleChartNow, CandleChartPrice } from "./head.tsx";
import type {
  CandleChartHeadProps,
  CandleChartNoteProps,
  CandleChartNowProps,
  CandleChartPriceProps,
} from "./head.tsx";
import { CandleChartMark } from "./mark.tsx";
import type { CandleChartMarkProps } from "./mark.tsx";
import { CandleChartNowButton, CandleChartPlot } from "./plot.tsx";
import type { CandleChartNowButtonProps, CandleChartPlotProps } from "./plot.tsx";
import type { CandleChartRootProps } from "./root-props.ts";
import { CandleChartRoot } from "./root.tsx";
import { CandleChartTable } from "./table.tsx";
import type { CandleChartTableProps } from "./table.tsx";

/** Live prices as candles, a line or a table, with parts for the layout. */
export const CandleChart = Object.assign(CandleChartRoot, {
  Root: CandleChartRoot,
  Head: CandleChartHead,
  Now: CandleChartNow,
  Price: CandleChartPrice,
  Note: CandleChartNote,
  Body: CandleChartBody,
  Plot: CandleChartPlot,
  Mark: CandleChartMark,
  NowButton: CandleChartNowButton,
  Table: CandleChartTable,
});

/** The props of all parts by name, such as `CandleChart["PlotProps"]`. */
export type CandleChart = {
  Props: CandleChartRootProps;
  RootProps: CandleChartRootProps;
  HeadProps: CandleChartHeadProps;
  NowProps: CandleChartNowProps;
  PriceProps: CandleChartPriceProps;
  NoteProps: CandleChartNoteProps;
  BodyProps: CandleChartBodyProps;
  PlotProps: CandleChartPlotProps;
  MarkProps: CandleChartMarkProps;
  NowButtonProps: CandleChartNowButtonProps;
  TableProps: CandleChartTableProps;
};

export { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
export type { CandleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
export type { Candle } from "@rivetjs/cdk/candle-chart";
export * from "./body.tsx";
export { useCandleChart } from "./context.ts";
export type { CandleChartState } from "./context.ts";
export { CandleChartHead, CandleChartNote, CandleChartNow, CandleChartPrice } from "./head.tsx";
export type {
  CandleChartHeadProps,
  CandleChartNoteProps,
  CandleChartNowProps,
  CandleChartPriceProps,
} from "./head.tsx";
export type { CandleChartLabels } from "./labels.ts";
export * from "./mark.tsx";
export * from "./plot.tsx";
export type {
  CandleChartKind,
  CandleChartRootProps,
  CandleChartRootProps as CandleChartProps,
} from "./root-props.ts";
export * from "./root.tsx";
export { CandleChartTable } from "./table.tsx";
export type { CandleChartTableProps } from "./table.tsx";
