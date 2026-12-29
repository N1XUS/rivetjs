import { HoverCardArrow, HoverCardContent, HoverCardRoot, HoverCardTrigger } from "./hover-card.tsx";
import type {
  HoverCardArrowProps,
  HoverCardContentProps,
  HoverCardRootProps,
  HoverCardTriggerProps,
} from "./hover-card.tsx";

/** A card that shows more about a name or a link while the pointer rests on it. */
export const HoverCard = Object.assign(HoverCardRoot, {
  Root: HoverCardRoot,
  Trigger: HoverCardTrigger,
  Content: HoverCardContent,
  Arrow: HoverCardArrow,
});

/** The props of all parts by name, such as `HoverCard["ContentProps"]`. */
export type HoverCard = {
  Props: HoverCardRootProps;
  RootProps: HoverCardRootProps;
  TriggerProps: HoverCardTriggerProps;
  ContentProps: HoverCardContentProps;
  ArrowProps: HoverCardArrowProps;
};

export { HoverCardRoot, HoverCardTrigger, HoverCardContent, HoverCardArrow } from "./hover-card.tsx";
export type {
  HoverCardRootProps,
  HoverCardRootProps as HoverCardProps,
  HoverCardTriggerProps,
  HoverCardTriggerSpanProps,
  HoverCardContentProps,
  HoverCardArrowProps,
} from "./hover-card.tsx";

export { hoverCardVariants } from "../../../styles/src/components/hover-card/index.ts";

export type { HoverCardVariants } from "../../../styles/src/components/hover-card/index.ts";
