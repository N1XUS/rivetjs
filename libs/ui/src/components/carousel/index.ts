import { CarouselContent, CarouselItem, CarouselRoot } from "./carousel.tsx";
import type { CarouselContentProps, CarouselItemProps, CarouselRootProps } from "./carousel.tsx";
import { CarouselNext, CarouselPrevious, CarouselRotationControl } from "./controls.tsx";
import type { CarouselControlProps, CarouselRotationControlProps } from "./controls.tsx";
import { CarouselCounter } from "./counter.tsx";
import type { CarouselCounterProps } from "./counter.tsx";
import { CarouselDot, CarouselDots, CarouselThumbnail, CarouselThumbnails } from "./tabs.tsx";
import type {
  CarouselDotProps,
  CarouselDotsProps,
  CarouselThumbnailProps,
  CarouselThumbnailsProps,
} from "./tabs.tsx";

/** Slides in a row that people drag, step through or let run. */
export const Carousel = Object.assign(CarouselRoot, {
  Root: CarouselRoot,
  Content: CarouselContent,
  Item: CarouselItem,
  Previous: CarouselPrevious,
  Next: CarouselNext,
  RotationControl: CarouselRotationControl,
  Dots: CarouselDots,
  Dot: CarouselDot,
  Thumbnails: CarouselThumbnails,
  Thumbnail: CarouselThumbnail,
  Counter: CarouselCounter,
});

/** The props of all parts by name, such as `Carousel["ItemProps"]`. */
export type Carousel = {
  Props: CarouselRootProps;
  RootProps: CarouselRootProps;
  ContentProps: CarouselContentProps;
  ItemProps: CarouselItemProps;
  PreviousProps: CarouselControlProps;
  NextProps: CarouselControlProps;
  RotationControlProps: CarouselRotationControlProps;
  DotsProps: CarouselDotsProps;
  DotProps: CarouselDotProps;
  ThumbnailsProps: CarouselThumbnailsProps;
  ThumbnailProps: CarouselThumbnailProps;
  CounterProps: CarouselCounterProps;
};

export {
  CarouselContent,
  CarouselCounter,
  CarouselDot,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselRoot,
  CarouselRotationControl,
  CarouselThumbnail,
  CarouselThumbnails,
};

export type { CarouselOrientation } from "./context.ts";
export type {
  CarouselRootProps,
  CarouselRootProps as CarouselProps,
  CarouselContentProps,
  CarouselItemProps,
} from "./carousel.tsx";
export type { CarouselControlProps, CarouselRotationControlProps } from "./controls.tsx";
export type {
  CarouselDotsProps,
  CarouselDotProps,
  CarouselThumbnailsProps,
  CarouselThumbnailProps,
} from "./tabs.tsx";
export type { CarouselCounterProps } from "./counter.tsx";

export { carouselVariants } from "../../../styles/src/components/carousel/index.ts";

export type { CarouselVariants } from "../../../styles/src/components/carousel/index.ts";
