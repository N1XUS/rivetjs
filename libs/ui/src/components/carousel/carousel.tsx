import {
  Carousel as CarouselPrimitive,
  CarouselContainer as CarouselContainerPrimitive,
  CarouselSlide as CarouselSlidePrimitive,
  CarouselViewport as CarouselViewportPrimitive,
} from "@rivetjs/cdk/carousel";
import type {
  CarouselContainerProps as CarouselContainerPrimitiveProps,
  CarouselProps as CarouselPrimitiveProps,
  CarouselSlideProps as CarouselSlidePrimitiveProps,
} from "@rivetjs/cdk/carousel";
import { resumedId } from "@rivetjs/cdk/id";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CarouselVariants } from "../../../styles/src/components/carousel/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, liveClass, renderClass, splitLive } from "../../utils/live.tsx";
import { CarouselContext, join, slotsOf } from "./context.ts";
import type { CarouselContextValue, CarouselOrientation, ClassValue } from "./context.ts";
import { revealThumbnail } from "./reveal-thumbnail.ts";

// @rivet-class-resolvers slotsOf

/** What an app passes to `Carousel`: its look, and all that the carousel of the cdk takes. */
export interface CarouselRootProps
  extends Omit<CarouselPrimitiveProps, "axis">, Omit<CarouselVariants, "orientation"> {
  /**
   * Slide axis (embla `axis`: `x` / `y`); read once. A vertical carousel needs a viewport height (`--carousel-height`).
   * @default "horizontal"
   */
  orientation?: CarouselOrientation;
}

/** Holds the slides, the buttons and all other parts, and knows which slide is selected. */
export const CarouselRoot = (props: CarouselRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "size",
    "placement",
    "orientation",
    "id",
    "onSelect",
  ]);
  const orientation = local.orientation ?? "horizontal";
  const id = local.id || resumedId();
  const onSelect = local.onSelect;
  const context: CarouselContextValue = {
    get size() {
      return local.size ?? "md";
    },
    orientation,
    get placement() {
      return local.placement ?? "inside";
    },
  };
  /** Our class and the one of the app. */
  const classOf = () => composeTwRenderProps(local.class as ClassValue<never>, slotsOf(context).base());
  const cls = liveClass(hasLiveProp(local, ["class", "size", "placement"]), classOf);
  /** Shows the thumbnail of the new slide, then tells the app. */
  const select = (index: number) => {
    revealThumbnail(id, index);
    onSelect?.(index);
  };
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <CarouselPrimitive
      data-slot="carousel"
      {...rest}
      id={id}
      axis={orientation === "vertical" ? "y" : "x"}
      class={cls as never}
      onSelect={select}
    >
      {local.children}
    </CarouselPrimitive>
  );
  return (
    <Provider token={CarouselContext} value={context}>
      {content()}
    </Provider>
  );
};

/** Props of the row of slides. `class` goes to the row, `viewportClass` to the window around it. */
export interface CarouselContentProps<T = unknown> extends CarouselContainerPrimitiveProps<T> {
  /** Class of the clipping viewport (the drag surface) around the track. */
  viewportClass?: string;
}

/** The row of slides in the window that shows a part of it. */
export const CarouselContent = <T,>(props: CarouselContentProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as CarouselContentProps<unknown>, [
    "children",
    "class",
    "viewportClass",
  ]);
  const context = useContext(CarouselContext);
  /** Our class for the window and the one of the app. */
  const viewportClassOf = () => join(slotsOf(context).viewport(), local.viewportClass);
  /** Our class for the row and the one of the app. */
  const classOf = () => composeTwRenderProps(local.class as ClassValue<never>, slotsOf(context).content());
  const isLive = hasLiveProp(local, ["class", "viewportClass"]);
  // Written out, not `liveClass`: a function in sight tells the build that the row follows the carousel.
  const cls = isLive ? (values: never) => renderClass(classOf(), values) : classOf();
  const viewportClass = isLive ? () => viewportClassOf() : viewportClassOf();
  return (
    <CarouselViewportPrimitive class={viewportClass as never} data-slot="carousel-viewport">
      <CarouselContainerPrimitive data-slot="carousel-content" {...rest} class={cls as never}>
        {local.children as never}
      </CarouselContainerPrimitive>
    </CarouselViewportPrimitive>
  );
};

/** Props of one slide, those of the cdk. */
export type CarouselItemProps = CarouselSlidePrimitiveProps;

/** One slide, with anything in it. */
export const CarouselItem = (props: CarouselItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CarouselContext);
  /** Our class and the one of the app. */
  const classOf = () => composeTwRenderProps(local.class as ClassValue<never>, slotsOf(context).item());
  // Written out, not `liveClass`: a function in sight tells the build that the slide follows the carousel.
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();
  return (
    <CarouselSlidePrimitive data-slot="carousel-item" {...rest} class={cls as never}>
      {local.children}
    </CarouselSlidePrimitive>
  );
};
