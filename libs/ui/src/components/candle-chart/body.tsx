import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { CandleChartPlot } from "./plot.tsx";
import { CandleChartTable } from "./table.tsx";

const SLOTS = candleChartVariants();

/** Props of the box with the chart and the table. */
export interface CandleChartBodyProps extends PartProps<"div"> {
  /** What shows the prices. The table lies on the plot. @default Plot and Table */
  children?: Content;
}

/** As high as `height` says. The table lies on the plot. */
export const CandleChartBody = (props: CandleChartBodyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.body, local.class)}>
      {local.children ?? (
        <>
          <CandleChartPlot />
          <CandleChartTable />
        </>
      )}
    </div>
  );
};
