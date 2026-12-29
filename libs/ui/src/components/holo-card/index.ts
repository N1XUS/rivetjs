import {
  HoloCardContent,
  HoloCardFrame,
  HoloCardImage,
  HoloCardInset,
  HoloCardPattern,
  HoloCardRotator,
  HoloCardShine,
  HoloCardShinePattern,
  HoloCardSurface,
} from "./layers.tsx";
import type { HoloCardContentProps, HoloCardDivProps } from "./layers.tsx";
import { HoloCardRoot } from "./root.tsx";
import type { HoloCardRootProps } from "./root.tsx";

/** A card that tilts in space and shines like a trading card, built from layers that you choose. */
export const HoloCard = Object.assign(HoloCardRoot, {
  Root: HoloCardRoot,
  Rotator: HoloCardRotator,
  Frame: HoloCardFrame,
  Surface: HoloCardSurface,
  Image: HoloCardImage,
  Inset: HoloCardInset,
  Pattern: HoloCardPattern,
  Content: HoloCardContent,
  Shine: HoloCardShine,
  ShinePattern: HoloCardShinePattern,
});

/** The props of the parts by name, `HoloCard["DivProps"]` for every layer without props of its own. */
export type HoloCard = {
  Props: HoloCardRootProps;
  RootProps: HoloCardRootProps;
  ContentProps: HoloCardContentProps;
  DivProps: HoloCardDivProps;
};

export {
  HoloCardRoot,
  HoloCardRotator,
  HoloCardFrame,
  HoloCardSurface,
  HoloCardImage,
  HoloCardInset,
  HoloCardPattern,
  HoloCardContent,
  HoloCardShine,
  HoloCardShinePattern,
};
export type { HoloCardRootProps, HoloCardRootProps as HoloCardProps, HoloCardContentProps, HoloCardDivProps };

export { holoCardVariants } from "../../../styles/src/components/holo-card/index.ts";
export type { HoloCardVariants } from "../../../styles/src/components/holo-card/index.ts";
