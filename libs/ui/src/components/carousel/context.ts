import type { CarouselState } from "@rivetjs/cdk/carousel";
import { createContext } from "@rivetjs/reactivity";

import type { CarouselVariants } from "../../../styles/src/components/carousel/index.ts";
import { carouselVariants } from "../../../styles/src/components/carousel/index.ts";

/** The way the slides move. */
export type CarouselOrientation = "horizontal" | "vertical";

/** The look that the root shares with its parts. */
export interface CarouselContextValue {
  /** Size of the carousel, and of its buttons unless they have their own. */
  size?: CarouselVariants["size"];
  /** The way the slides move. It turns the icons of the buttons. */
  orientation?: CarouselOrientation;
  /** Whether the buttons stand over the slides or beside them. */
  placement?: CarouselVariants["placement"];
}

/** Connects the root with its parts. */
export const CarouselContext = createContext<CarouselContextValue>({});

/** The functions that give the class of each part. */
type CarouselSlots = ReturnType<typeof carouselVariants>;

const SLOTS: Record<string, CarouselSlots> = {};

/** The classes for the look of a carousel, worked out once. A part outside of one takes the usual look. */
export const slotsOf = (context: CarouselContextValue): CarouselSlots => {
  const { size = "md", orientation = "horizontal", placement = "inside" } = context;
  return (SLOTS[`${size}|${orientation}|${placement}`] ??= carouselVariants({
    orientation,
    placement,
    size,
  }));
};

/** A `class` as an app gives it, which may depend on the state of the part. */
export type ClassValue<State> = string | ((state: State) => string | undefined) | undefined;

/** Puts classes into one string and leaves out what is missing. */
export const join = (...parts: (string | undefined)[]): string => parts.filter(Boolean).join(" ");

/** Whether the slides of this carousel run from right to left. */
export const isRightToLeft = (state: CarouselState | null | undefined): boolean =>
  state?.options.direction === "rtl";
