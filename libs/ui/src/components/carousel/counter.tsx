import { CarouselStateContext } from "@rivetjs/cdk/carousel";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import { CarouselContext, join, slotsOf } from "./context.ts";

/** Props of the counter, which takes nothing else. */
export interface CarouselCounterProps {
  /** Added to our class, and wins over it. */
  class?: string;
  /** Id of the element, for example for a label. */
  id?: string;
  /** Text between the selected snap and the snap count. @default " / " */
  separator?: string;
}

/** Says which slide is selected and how many there are, such as "2 / 5". */
export const CarouselCounter = (props: CarouselCounterProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "id", "separator"]);
  const context = useContext(CarouselContext);
  const state = useContext(CarouselStateContext);
  if (!state) throw new Error("<Carousel.Counter> must be rendered inside a <Carousel>.");
  const separator = local.separator ?? " / ";
  return (
    <span id={local.id} class={join(slotsOf(context).counter(), local.class)} data-slot="carousel-counter">
      {state.selectedIndex() + 1}
      {separator}
      {state.snapCount()}
    </span>
  );
};
