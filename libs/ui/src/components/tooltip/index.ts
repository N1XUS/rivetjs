// Ported from HeroUI v3.2.6 packages/react/src/components/tooltip/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TooltipArrow, TooltipContent, TooltipRoot, TooltipTrigger } from "./tooltip.tsx";
import type {
  TooltipArrowProps,
  TooltipContentProps,
  TooltipRootProps,
  TooltipTriggerDivProps,
} from "./tooltip.tsx";

/** A short text beside an element, on hover and on keyboard focus. */
export const Tooltip = Object.assign(TooltipRoot, {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Content: TooltipContent,
  Arrow: TooltipArrow,
});

/** The props of all parts by name, such as `Tooltip["ContentProps"]`. */
export type Tooltip = {
  Props: TooltipRootProps;
  RootProps: TooltipRootProps;
  TriggerProps: TooltipTriggerDivProps;
  ContentProps: TooltipContentProps;
  ArrowProps: TooltipArrowProps;
};

export { TooltipRoot, TooltipTrigger, TooltipContent, TooltipArrow };

export type {
  TooltipRootProps,
  TooltipRootProps as TooltipProps,
  TooltipArrowProps,
  TooltipContentProps,
  TooltipTriggerProps,
} from "./tooltip.tsx";

export { tooltipVariants } from "../../../styles/src/components/tooltip/index.ts";

export type { TooltipVariants } from "../../../styles/src/components/tooltip/index.ts";
