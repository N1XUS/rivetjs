import type { Candle } from "@rivetjs/cdk/candle-chart";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { candleChartVariants } from "../../../styles/src/components/candle-chart/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useCandles } from "./context.ts";

const SLOTS = candleChartVariants();

/** What a function that draws cells gets. */
export interface CandleChartCellsState {
  /** Our own cells, to put yours beside them. */
  defaultCells: () => Content;
}

/** Props of the table with the newest candles. */
export interface CandleChartTableProps extends ElementProps<"div"> {
  /** How many of the newest candles it has. @default 40 */
  rows?: number;
  /** The `<th scope="col">` cells. A function gets ours. */
  head?: PartChildren<CandleChartCellsState>;
  /** The cells of one candle, `<th scope="row">` and `<td>`. The second argument draws ours. */
  children?: (candle: () => Candle, state: CandleChartCellsState) => Content;
}

/** The newest candles as numbers, while `kind` is `"table"`. */
export const CandleChartTable = (props: CandleChartTableProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "head", "ref", "rows"]);
  const { candles, kind, label, words } = useCandles("CandleChart.Table");
  /** Draws our own names of the columns. */
  const headCells = (): Content =>
    (["time", "open", "high", "low", "close"] as const).map((name) => (
      <th scope="col">{words.label(name)}</th>
    ));
  /** Draws our own cells of one candle. */
  const cells = (candle: () => Candle): Content => (
    <>
      <th scope="row">{words.clock(candle().time, candles.step())}</th>
      <td>{words.price(candle().open)}</td>
      <td>{words.price(candle().high)}</td>
      <td>{words.price(candle().low)}</td>
      <td>{words.price(candle().close)}</td>
    </>
  );
  return (
    <>
      {kind() === "table" && (
        <div
          aria-label={label() ?? words.label("chart")}
          role="region"
          tabIndex={0}
          {...rest}
          ref={local.ref}
          class={composeSlotClassName(SLOTS.scroll, local.class)}
        >
          <table class={SLOTS.table()} data-slot="candle-chart-table">
            <thead>
              <tr>
                {local.head === undefined
                  ? headCells()
                  : renderChildren(local.head, { defaultCells: headCells })}
              </tr>
            </thead>
            <tbody>
              <For each={candles.newest(local.rows ?? 40)} by={(candle) => candle.time}>
                {(candle) => (
                  <tr>
                    {local.children
                      ? local.children(candle, { defaultCells: () => cells(candle) })
                      : cells(candle)}
                  </tr>
                )}
              </For>
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};
