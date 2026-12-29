import { SegmentItem, SegmentRoot, SegmentSeparator } from "./segment.tsx";
import type { SegmentItemProps, SegmentRootProps, SegmentSeparatorSpanProps } from "./segment.tsx";

/** A row of a few options of which one is chosen. */
export const Segment = Object.assign(SegmentRoot, {
  Root: SegmentRoot,
  Item: SegmentItem,
  Separator: SegmentSeparator,
});

/** The props of all parts by name, such as `Segment["ItemProps"]`. */
export type Segment = {
  Props: SegmentRootProps;
  RootProps: SegmentRootProps;
  ItemProps: SegmentItemProps;
  SeparatorProps: SegmentSeparatorSpanProps;
};

export { SegmentRoot, SegmentItem, SegmentSeparator, SegmentContext } from "./segment.tsx";
export type {
  SegmentRootProps,
  SegmentRootProps as SegmentProps,
  SegmentItemProps,
  SegmentItemRenderProps,
  SegmentSeparatorProps,
  SegmentSeparatorSpanProps,
} from "./segment.tsx";

export { segmentVariants } from "../../../styles/src/components/segment/index.ts";

export type { SegmentVariants } from "../../../styles/src/components/segment/index.ts";
