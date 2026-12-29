import {
  TimelineConnector,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineRail,
  TimelineRoot,
} from "./timeline.tsx";
import type {
  TimelineConnectorProps,
  TimelineContentProps,
  TimelineItemProps,
  TimelineMarkerProps,
  TimelineRailProps,
  TimelineRootProps,
} from "./timeline.tsx";

/** Events in the order they happened, along a line, for a history or a log. */
export const Timeline = Object.assign(TimelineRoot, {
  Root: TimelineRoot,
  Item: TimelineItem,
  Rail: TimelineRail,
  Marker: TimelineMarker,
  Connector: TimelineConnector,
  Content: TimelineContent,
});

/** The props of all parts by name, such as `Timeline["ItemProps"]`. */
export type Timeline = {
  Props: TimelineRootProps;
  RootProps: TimelineRootProps;
  ItemProps: TimelineItemProps;
  RailProps: TimelineRailProps;
  MarkerProps: TimelineMarkerProps;
  ConnectorProps: TimelineConnectorProps;
  ContentProps: TimelineContentProps;
};

export {
  TimelineRoot,
  TimelineItem,
  TimelineRail,
  TimelineMarker,
  TimelineConnector,
  TimelineContent,
  useTimelineItem,
} from "./timeline.tsx";
export type {
  TimelineRootProps,
  TimelineRootProps as TimelineProps,
  TimelineItemProps,
  TimelineRailProps,
  TimelineMarkerProps,
  TimelineConnectorProps,
  TimelineContentProps,
  TimelineStatus,
  TimelineSide,
  TimelineAlign,
  TimelineItemContextValue,
} from "./timeline.tsx";

export { timelineVariants } from "../../../styles/src/components/timeline/index.ts";

export type { TimelineVariants } from "../../../styles/src/components/timeline/index.ts";
