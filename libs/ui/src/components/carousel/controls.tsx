import {
  CarouselNext as CarouselNextPrimitive,
  CarouselPrevious as CarouselPreviousPrimitive,
  CarouselRotationControl as CarouselRotationControlPrimitive,
  CarouselStateContext,
} from "@rivetjs/cdk/carousel";
import type {
  CarouselButtonProps as CarouselButtonPrimitiveProps,
  CarouselRotationControlProps as CarouselRotationControlPrimitiveProps,
} from "@rivetjs/cdk/carousel";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Pause, Play } from "lucide";

import type { ButtonVariants } from "../../../styles/src/components/button/index.ts";
import { buttonVariants } from "../../../styles/src/components/button/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CarouselContext, isRightToLeft, join, slotsOf } from "./context.ts";
import type { CarouselContextValue, ClassValue } from "./context.ts";

// @rivet-class-resolvers slotsOf

/** Props of the buttons to the previous and to the next slide. */
export interface CarouselControlProps extends CarouselButtonPrimitiveProps {
  /** Look of the button, as for `Button`. @default "tertiary" (on the overlay surface with `placement="inside"`) */
  variant?: ButtonVariants["variant"];
  /** Size of the button, as for `Button`. @default the carousel size */
  size?: ButtonVariants["size"];
}

/** The props of a button that its class depends on. */
const STYLE_PROPS = ["class", "variant", "size"] as const;

/** The class of a button to another slide: that of our `Button`, those of the carousel, and the one of the app. */
const controlClassOf = (
  context: CarouselContextValue,
  given: Pick<CarouselControlProps, "class" | "variant" | "size">,
  side: "previous" | "next",
) =>
  composeTwRenderProps(
    given.class as ClassValue<never>,
    join(
      buttonVariants({
        isIconOnly: true,
        size: given.size ?? context.size,
        variant: given.variant ?? "tertiary",
      }),
      slotsOf(context).control(),
      slotsOf(context)[side](),
    ),
  );

/** Goes to the slide before. */
export const CarouselPrevious = (props: CarouselControlProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "variant", "size"]);
  const context = useContext(CarouselContext);
  const sideways = isRightToLeft(useContext(CarouselStateContext)) ? ChevronRight : ChevronLeft;
  const icon = context.orientation === "vertical" ? ChevronUp : sideways;
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: never) => renderClass(controlClassOf(context, local, "previous"), values)
    : controlClassOf(context, local, "previous");
  return (
    <CarouselPreviousPrimitive data-slot="carousel-previous" {...rest} class={cls as never}>
      {local.children ?? <Icon icon={icon} data-slot="carousel-previous-icon" />}
    </CarouselPreviousPrimitive>
  );
};

/** Goes to the slide after. */
export const CarouselNext = (props: CarouselControlProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "variant", "size"]);
  const context = useContext(CarouselContext);
  const sideways = isRightToLeft(useContext(CarouselStateContext)) ? ChevronLeft : ChevronRight;
  const icon = context.orientation === "vertical" ? ChevronDown : sideways;
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: never) => renderClass(controlClassOf(context, local, "next"), values)
    : controlClassOf(context, local, "next");
  return (
    <CarouselNextPrimitive data-slot="carousel-next" {...rest} class={cls as never}>
      {local.children ?? <Icon icon={icon} data-slot="carousel-next-icon" />}
    </CarouselNextPrimitive>
  );
};

/** Props of the button that stops and starts slides that move by themselves. */
export interface CarouselRotationControlProps extends CarouselRotationControlPrimitiveProps {
  /** Look of the button, as for `Button`. @default "tertiary" */
  variant?: ButtonVariants["variant"];
  /** Size of the button, as for `Button`. @default "sm" */
  size?: ButtonVariants["size"];
}

/** Stops and starts slides that move by themselves. */
export const CarouselRotationControl = (props: CarouselRotationControlProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "variant", "size"]);
  const context = useContext(CarouselContext);
  /** The class of our `Button`, that of the carousel, and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as ClassValue<never>,
      join(
        buttonVariants({
          isIconOnly: true,
          size: local.size ?? "sm",
          variant: local.variant ?? "tertiary",
        }),
        slotsOf(context).rotationControl(),
      ),
    );
  const cls = hasLiveProp(local, STYLE_PROPS) ? (values: never) => renderClass(classOf(), values) : classOf();
  /** Both icons: the css hides one by `data-rotating`, so nothing has to change here. */
  const icons = () => (
    <>
      <Icon icon={Pause} data-slot="carousel-pause-icon" />
      <Icon icon={Play} data-slot="carousel-play-icon" />
    </>
  );
  return (
    <CarouselRotationControlPrimitive data-slot="carousel-rotation-control" {...rest} class={cls as never}>
      {local.children ?? icons()}
    </CarouselRotationControlPrimitive>
  );
};
