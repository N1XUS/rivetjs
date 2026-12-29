// Parts and behaviour of Radix UI ScrollArea (@radix-ui/react-scroll-area 1.3.0, MIT, © 2022 WorkOS).
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "./scroll-area.tsx";
import type {
  ScrollAreaCornerProps,
  ScrollAreaRootProps,
  ScrollAreaScrollbarProps,
  ScrollAreaThumbProps,
  ScrollAreaViewportProps,
} from "./scroll-area.tsx";

/** An area that scrolls as the browser does, with thin scrollbars of ours drawn on top. */
export const ScrollArea = Object.assign(ScrollAreaRoot, {
  Root: ScrollAreaRoot,
  Viewport: ScrollAreaViewport,
  Scrollbar: ScrollAreaScrollbar,
  Thumb: ScrollAreaThumb,
  Corner: ScrollAreaCorner,
});

/** The props of all parts by name, such as `ScrollArea["ScrollbarProps"]`. */
export type ScrollArea = {
  Props: ScrollAreaRootProps;
  RootProps: ScrollAreaRootProps;
  ViewportProps: ScrollAreaViewportProps;
  ScrollbarProps: ScrollAreaScrollbarProps;
  ThumbProps: ScrollAreaThumbProps;
  CornerProps: ScrollAreaCornerProps;
};

export { ScrollAreaCorner, ScrollAreaRoot, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport };

export type {
  ScrollAreaCornerProps,
  ScrollAreaRootProps,
  ScrollAreaRootProps as ScrollAreaProps,
  ScrollAreaScrollbarProps,
  ScrollAreaShadow,
  ScrollAreaThumbProps,
  ScrollAreaViewportProps,
} from "./scroll-area.tsx";

export { scrollAreaVariants } from "../../../styles/src/components/scroll-area/index.ts";

export type { ScrollAreaVariants } from "../../../styles/src/components/scroll-area/index.ts";
