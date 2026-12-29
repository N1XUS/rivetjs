import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chartTooltipVariants } from "../../../styles/src/components/chart-tooltip/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";

/** Props of a plain part: the attributes of a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "children" | "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};
/** Props of a part that is a piece of text: the attributes of a `span`. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "children" | "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** The shape of the color mark in front of a series: a dot or a short upright line. */
type Indicator = "dot" | "line";

/** Hands the shape of the color marks from the tooltip to its rows. */
const ChartTooltipContext = createContext<{
  /** The shape of the color marks, a dot when nothing is given. */
  indicator?: Indicator;
}>({});

const SLOTS = chartTooltipVariants();

/** Props of the card that names the values at one point of a chart. */
interface ChartTooltipRootProps extends DivProps {
  /** Whether the card is there at all. With `false` nothing is drawn. @default true */
  active?: boolean;
  /** The shape of the color mark in front of each series. @default "dot" */
  indicator?: Indicator;
}

/** The card with the values at one point of a chart. The charts show it by hover and by keyboard focus. */
const ChartTooltipRoot = (props: ChartTooltipRootProps): JSX.Element => {
  const { active, indicator, class: cls, children, ...rest } = props;
  if (active === false) return null as unknown as JSX.Element;
  /** The card itself, made inside of the provider so that its rows find the context. */
  const content = () => (
    <div
      class={composeSlotClassName(SLOTS.base, cls)}
      data-slot="chart-tooltip"
      data-indicator={indicator ?? "dot"}
      {...rest}
    >
      {children}
    </div>
  );
  return (
    <Provider token={ChartTooltipContext} value={{ indicator }}>
      {content()}
    </Provider>
  );
};

/** The line at the top, which says what the point is, such as a month. */
const ChartTooltipHeader = (props: DivProps): JSX.Element => {
  const { class: cls, children, ...rest } = props;
  return (
    <div class={composeSlotClassName(SLOTS.header, cls)} data-slot="chart-tooltip-header" {...rest}>
      {children}
    </div>
  );
};

/** One row of the card: the color, the name and the value of a series. */
const ChartTooltipItem = (props: DivProps): JSX.Element => {
  const { class: cls, children, ...rest } = props;
  return (
    <div class={composeSlotClassName(SLOTS.item, cls)} data-slot="chart-tooltip-item" {...rest}>
      {children}
    </div>
  );
};

/** Props of the color mark in front of a series. */
interface ChartTooltipIndicatorProps extends Omit<SpanProps, "children"> {
  /** The color of the series, any CSS color. Without it the accent color. */
  color?: string;
  /** The shape of this mark. @default the one of the tooltip */
  indicator?: Indicator;
}

/** The small mark in the color of the series, so that a row is found again in the chart. */
const ChartTooltipIndicator = (props: ChartTooltipIndicatorProps): JSX.Element => {
  const { class: cls, color, indicator, style, ...rest } = props;
  const context = useContext(ChartTooltipContext);
  const shape = indicator ?? context.indicator ?? "dot";
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.indicator, `chart-tooltip__indicator--${shape} ${cls ?? ""}`.trim())}
      data-slot="chart-tooltip-indicator"
      {...rest}
      style={{ ...(color ? { "--chart-color": color } : {}), ...((style as object | undefined) ?? {}) }}
    />
  );
};

/** The name of the series in a row. */
const ChartTooltipLabel = (props: SpanProps): JSX.Element => {
  const { class: cls, children, ...rest } = props;
  return (
    <span class={composeSlotClassName(SLOTS.label, cls)} data-slot="chart-tooltip-label" {...rest}>
      {children}
    </span>
  );
};

/** The value of the series, at the end of the row. */
const ChartTooltipValue = (props: SpanProps): JSX.Element => {
  const { class: cls, children, ...rest } = props;
  return (
    <span class={composeSlotClassName(SLOTS.value, cls)} data-slot="chart-tooltip-value" {...rest}>
      {children}
    </span>
  );
};

/** One series at the point: its name, value and color. */
interface ChartTooltipPayloadEntry {
  /** The name of the series, as people read it. */
  name: string;
  /** The value of the series at this point. */
  value: number | string;
  /** The color of the series, any CSS color. */
  color?: string;
}

/** Props of the card that builds its rows out of data. */
interface ChartTooltipContentProps extends Omit<ChartTooltipRootProps, "children"> {
  /** What the point is, such as a month. Stands at the top of the card. */
  label?: string | number;
  /** The series at this point. Each entry becomes a row. */
  payload?: ChartTooltipPayloadEntry[];
  /** Leaves out the line at the top, which says what `label` holds, such as the month. @default false */
  hideHeader?: boolean;
  /** Turns `label` into what stands at the top, for example a date into a weekday. */
  labelFormatter?: (label: string | number) => Content;
  /** Turns a value into what stands in its row, for example a number into a price. */
  valueFormatter?: (value: number | string) => Content;
}

/** The whole card out of data: a header from `label` and a row for every entry of `payload`. */
const ChartTooltipContent = (props: ChartTooltipContentProps): JSX.Element => {
  const { label, payload, hideHeader, labelFormatter, valueFormatter, ...rest } = props;
  const rows = payload ?? [];
  return (
    <ChartTooltipRoot {...rest}>
      {hideHeader || label == null ? null : (
        <ChartTooltipHeader>{labelFormatter ? labelFormatter(label) : String(label)}</ChartTooltipHeader>
      )}
      {rows.map((entry) => (
        <ChartTooltipItem>
          <ChartTooltipIndicator color={entry.color} />
          <ChartTooltipLabel>{entry.name}</ChartTooltipLabel>
          <ChartTooltipValue>
            {valueFormatter ? valueFormatter(entry.value) : String(entry.value)}
          </ChartTooltipValue>
        </ChartTooltipItem>
      ))}
    </ChartTooltipRoot>
  );
};

export {
  ChartTooltipRoot,
  ChartTooltipHeader,
  ChartTooltipItem,
  ChartTooltipIndicator,
  ChartTooltipLabel,
  ChartTooltipValue,
  ChartTooltipContent,
  ChartTooltipContext,
};
export type {
  ChartTooltipRootProps,
  ChartTooltipIndicatorProps,
  ChartTooltipContentProps,
  ChartTooltipPayloadEntry,
};
