import { ContextMeterBar } from "./bar.tsx";
import { ContextMeterFooter } from "./footer.tsx";
import { ContextMeterList } from "./list.tsx";
import { ContextMeterHeader, ContextMeterPopover } from "./panel.tsx";
import type { ContextMeterPopoverProps } from "./panel.tsx";
import { ContextMeterRoot } from "./root.tsx";
import type { ContextMeterRootProps } from "./root.tsx";
import { ContextMeterPercent, ContextMeterRing, ContextMeterTrigger } from "./trigger.tsx";
import type { ContextMeterTriggerProps } from "./trigger.tsx";

/** Shows how much of a conversation's memory is used, by what, and how to make room. */
export const ContextMeter = Object.assign(ContextMeterRoot, {
  Root: ContextMeterRoot,
  Trigger: ContextMeterTrigger,
  Ring: ContextMeterRing,
  Percent: ContextMeterPercent,
  Popover: ContextMeterPopover,
  Header: ContextMeterHeader,
  Bar: ContextMeterBar,
  List: ContextMeterList,
  Footer: ContextMeterFooter,
});

/** The props of the parts by name, such as `ContextMeter["RootProps"]`. */
export type ContextMeter = {
  Props: ContextMeterRootProps;
  RootProps: ContextMeterRootProps;
  TriggerProps: ContextMeterTriggerProps;
  PopoverProps: ContextMeterPopoverProps;
};

export { contextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
export type { ContextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
export * from "./bar.tsx";
export { useContextMeter } from "./context.ts";
export * from "./footer.tsx";
export type { ContextMeterLabels } from "./labels.ts";
export * from "./list.tsx";
export * from "./panel.tsx";
export * from "./root.tsx";
export type { ContextMeterRootProps as ContextMeterProps } from "./root.tsx";
export * from "./trigger.tsx";
export type { ContextItem, ContextMeterState, ContextPart } from "./types.ts";
export type { ContextMeterPercentProps, ContextMeterRingProps } from "./trigger.tsx";
