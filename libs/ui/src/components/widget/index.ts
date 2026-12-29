import {
  WidgetContent,
  WidgetDescription,
  WidgetFooter,
  WidgetHeader,
  WidgetLegend,
  WidgetLegendItem,
  WidgetRoot,
  WidgetTitle,
} from "./widget.tsx";
import type { WidgetLegendItemProps, WidgetPartProps, WidgetRootProps, WidgetTextProps } from "./widget.tsx";

/** A frame for one piece of a dashboard, with title, legend and a raised field for the content. */
export const Widget = Object.assign(WidgetRoot, {
  Root: WidgetRoot,
  Header: WidgetHeader,
  Title: WidgetTitle,
  Description: WidgetDescription,
  Content: WidgetContent,
  Footer: WidgetFooter,
  Legend: WidgetLegend,
  LegendItem: WidgetLegendItem,
});

/** The props of all parts by name, such as `Widget["LegendItemProps"]`. */
export type Widget = {
  Props: WidgetRootProps;
  RootProps: WidgetRootProps;
  PartProps: WidgetPartProps;
  TextProps: WidgetTextProps;
  LegendItemProps: WidgetLegendItemProps;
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
} from "./widget.tsx";
export type {
  WidgetRootProps,
  WidgetRootProps as WidgetProps,
  WidgetPartProps,
  WidgetTextProps,
  WidgetLegendItemProps,
} from "./widget.tsx";

export { widgetVariants } from "../../../styles/src/components/widget/index.ts";

export type { WidgetVariants } from "../../../styles/src/components/widget/index.ts";
