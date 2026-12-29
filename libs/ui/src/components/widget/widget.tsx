import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { widgetVariants } from "../../../styles/src/components/widget/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = widgetVariants();

/** Props of a plain part: the attributes of a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props of a part that is a piece of text: the attributes of a `span`. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props of the frame around one piece of a dashboard. */
interface WidgetRootProps extends DivProps, DOMRenderProps<"div", undefined> {}

/** A tinted frame for one piece of a dashboard, with its content on a lighter field inside. */
const WidgetRoot = (props: WidgetRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <dom.div class={composeSlotClassName(SLOTS.base, local.class)} data-slot="widget" {...rest} />;
};

/** Makes a plain part: a `div` with the class of its slot and your attributes. */
const divPart =
  (slot: "header" | "content" | "footer" | "legend", dataSlot: string) =>
  (props: DivProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };

/** Makes a part that is a piece of text: a `span` with the class of its slot and your attributes. */
const spanPart =
  (slot: "title" | "description", dataSlot: string) =>
  (props: SpanProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <span class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </span>
    );
  };

/** The row at the top: title and description on one side, the legend on the other. */
const WidgetHeader = divPart("header", "widget-header");
/** The raised field in the frame for a chart, a table or figures. */
const WidgetContent = divPart("content", "widget-content");
/** The row at the bottom for a note or a link in small text. */
const WidgetFooter = divPart("footer", "widget-footer");
/** Holds the `Widget.LegendItem` parts, which say what the colors of a chart mean. */
const WidgetLegend = divPart("legend", "widget-legend");
/** The name of the widget, a few words in the header. */
const WidgetTitle = spanPart("title", "widget-title");
/** A quieter text beside the title, such as the period that is shown. */
const WidgetDescription = spanPart("description", "widget-description");

/** Props of one color of the legend and what it stands for. */
interface WidgetLegendItemProps extends SpanProps {
  /** The color of the dot, any CSS color such as `var(--chart-1)` or `#0485f7`. */
  color: string;
  /** What the color stands for, such as the name of a series. */
  children?: Content;
}

/** One color of the legend: a dot and what it stands for. */
const WidgetLegendItem = (props: WidgetLegendItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color"]);
  return (
    <span
      class={composeSlotClassName(SLOTS.legendItem, local.class)}
      data-slot="widget-legend-item"
      style={{ "--widget-legend-color": local.color }}
      {...rest}
    >
      <span aria-hidden="true" class={SLOTS.legendItemDot()} data-slot="widget-legend-item-dot" />
      <span class={SLOTS.legendItemLabel()} data-slot="widget-legend-item-label">
        {local.children}
      </span>
    </span>
  );
};

export {
  WidgetRoot,
  WidgetHeader,
  WidgetTitle,
  WidgetDescription,
  WidgetContent,
  WidgetFooter,
  WidgetLegend,
  WidgetLegendItem,
};
export type {
  WidgetRootProps,
  DivProps as WidgetPartProps,
  SpanProps as WidgetTextProps,
  WidgetLegendItemProps,
};
