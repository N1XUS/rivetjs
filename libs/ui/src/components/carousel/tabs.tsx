import {
  CarouselDot as CarouselDotPrimitive,
  CarouselDots as CarouselDotsPrimitive,
} from "@rivetjs/cdk/carousel";
import type {
  CarouselDotProps as CarouselDotPrimitiveProps,
  CarouselDotsProps as CarouselDotsPrimitiveProps,
} from "@rivetjs/cdk/carousel";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CarouselContext, slotsOf } from "./context.ts";
import type { ClassValue } from "./context.ts";

// @rivet-class-resolvers slotsOf

/** Props of one dot. Its `index` says which slide it stands for. */
export type CarouselDotProps = CarouselDotPrimitiveProps;

/** Goes to one slide, and grows while that slide is selected. */
export const CarouselDot = (props: CarouselDotProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CarouselContext);
  /** Our class and the one of the app. */
  const classOf = () => composeTwRenderProps(local.class as ClassValue<never>, slotsOf(context).dot());
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();
  return (
    <CarouselDotPrimitive data-slot="carousel-dot" {...rest} class={cls as never}>
      {local.children}
    </CarouselDotPrimitive>
  );
};

/** Props of the row of dots. A function as `children` draws the dot of an index. */
export type CarouselDotsProps = CarouselDotsPrimitiveProps;

/** One dot for each place where the slides can stop. */
export const CarouselDots = (props: CarouselDotsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CarouselContext);
  /** Our class and the one of the app. */
  const classOf = () => composeTwRenderProps(local.class as ClassValue<never>, slotsOf(context).dots());
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();
  const children = local.children;
  return (
    <CarouselDotsPrimitive data-slot="carousel-dots" {...rest} class={cls as never}>
      {(index: number) => (children ? children(index) : <CarouselDot index={index} />)}
    </CarouselDotsPrimitive>
  );
};

/** Props of one thumbnail. Its `index` says which slide it stands for. */
export type CarouselThumbnailProps = CarouselDotPrimitiveProps;

/** Goes to one slide, with a small picture of it. */
export const CarouselThumbnail = (props: CarouselThumbnailProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CarouselContext);
  /** Our class and the one of the app. */
  const classOf = () => composeTwRenderProps(local.class as ClassValue<never>, slotsOf(context).thumbnail());
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();
  return (
    <CarouselDotPrimitive data-slot="carousel-thumbnail" {...rest} class={cls as never}>
      {local.children}
    </CarouselDotPrimitive>
  );
};

/** Props of the strip of thumbnails. */
export interface CarouselThumbnailsProps extends Omit<CarouselDotsPrimitiveProps, "children"> {
  /** Preview of snap `index` (an `img` covers the thumbnail), or a whole `Carousel.Thumbnail` when `custom`. */
  children: (index: number) => Content;
  /** `children` returns the `Carousel.Thumbnail` itself (custom classes / labels per thumbnail). */
  custom?: boolean;
}

/** One thumbnail for each place where the slides can stop. The strip scrolls to the selected one. */
export const CarouselThumbnails = (props: CarouselThumbnailsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "custom"]);
  const context = useContext(CarouselContext);
  /** Our class and the one of the app. */
  const classOf = () => composeTwRenderProps(local.class as ClassValue<never>, slotsOf(context).thumbnails());
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();
  const children = local.children;
  const custom = !!local.custom;
  return (
    <CarouselDotsPrimitive data-slot="carousel-thumbnails" {...rest} class={cls as never}>
      {(index: number) =>
        custom ? children(index) : <CarouselThumbnail index={index}>{children(index)}</CarouselThumbnail>
      }
    </CarouselDotsPrimitive>
  );
};
