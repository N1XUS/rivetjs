import { ResizableHandle, ResizableIndicator, ResizablePanel, ResizablePanelGroup } from "./resizable.tsx";
import type {
  ResizableHandleProps,
  ResizableIndicatorProps,
  ResizablePanelGroupProps,
  ResizablePanelProps,
} from "./resizable.tsx";

/** Panels side by side or stacked, with handles between them to change their sizes. */
export const Resizable = Object.assign(ResizablePanelGroup, {
  Group: ResizablePanelGroup,
  Panel: ResizablePanel,
  Handle: ResizableHandle,
  Indicator: ResizableIndicator,
});

/** The props of all parts by name, such as `Resizable["PanelProps"]`. */
export type Resizable = {
  Props: ResizablePanelGroupProps;
  GroupProps: ResizablePanelGroupProps;
  PanelProps: ResizablePanelProps;
  HandleProps: ResizableHandleProps;
  IndicatorProps: ResizableIndicatorProps;
};

export { ResizableHandle, ResizableIndicator, ResizablePanel, ResizablePanelGroup };

export type { ResizableHandleProps, ResizableIndicatorProps, ResizablePanelGroupProps, ResizablePanelProps };

// From the cdk: keep a layout for the next visit, change it from code.
export { cookieStorage, useDefaultLayout, useGroupRef, usePanelRef } from "@rivetjs/cdk/resizable";
export type { GroupImperativeHandle, Layout, PanelImperativeHandle, PanelSize } from "@rivetjs/cdk/resizable";

export { resizableVariants } from "../../../styles/src/components/resizable/index.ts";

export type { ResizableVariants } from "../../../styles/src/components/resizable/index.ts";
