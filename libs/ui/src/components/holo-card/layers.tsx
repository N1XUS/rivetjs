import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { holoCardVariants } from "../../../styles/src/components/holo-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";

const SLOTS = holoCardVariants();

/** Props of the parts that hold something: everything a `div` takes. */
export type HoloCardDivProps = PartProps<"div">;

/** The layer that tilts in space. Everything that should move with the card stands inside. */
export const HoloCardRotator = (props: HoloCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div class={composeSlotClassName(SLOTS.rotator, local.class)} data-slot="holo-card-rotator" {...rest}>
      {local.children}
    </div>
  );
};

/** The bounds of the card. It cuts what the tilt would move out of them. */
export const HoloCardFrame = (props: HoloCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div class={composeSlotClassName(SLOTS.frame, local.class)} data-slot="holo-card-frame" {...rest}>
      {local.children}
    </div>
  );
};

/** The body of the card with its background and round corners. */
export const HoloCardSurface = (props: HoloCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div class={composeSlotClassName(SLOTS.surface, local.class)} data-slot="holo-card-surface" {...rest}>
      {local.children}
    </div>
  );
};

/** A thin line along the inside of the edge. */
export const HoloCardInset = (props: ElementProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.inset, local.class)}
      data-slot="holo-card-inset"
      {...rest}
    />
  );
};

/** A texture below the content that does not move. */
export const HoloCardPattern = (props: ElementProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.pattern, local.class)}
      data-slot="holo-card-pattern"
      {...rest}
    />
  );
};

/** The texture that shows only where the light falls. */
export const HoloCardShinePattern = (props: ElementProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.shinePattern, local.class)}
      data-slot="holo-card-shine-pattern"
      {...rest}
    />
  );
};

/** The light that follows the pointer. Without children it shines on a `ShinePattern`. */
export const HoloCardShine = (props: HoloCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const children = local.children;
  return (
    <div
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.shine, local.class)}
      data-slot="holo-card-shine"
      {...rest}
    >
      {children === undefined ? <HoloCardShinePattern /> : children}
    </div>
  );
};

/** Props of the picture: everything an `img` takes. */
type HoloCardImageProps = ElementProps<"img"> & {
  /** What the picture shows, for people who do not see it. Empty when it is only decoration. */
  alt: string;
};

/** A picture that fills the card, below all other layers. */
export const HoloCardImage = (props: HoloCardImageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <img
      class={composeSlotClassName(SLOTS.image, local.class)}
      data-slot="holo-card-image"
      draggable={false}
      {...rest}
    />
  );
};

/** Props of a layer with content, together with everything a `div` takes. */
export interface HoloCardContentProps extends HoloCardDivProps {
  /** Whether the layer moves a little against the tilt. @default true */
  parallax?: boolean;
}

/** Text and signs on the card, as a layer that fills it. Use several to place things at different edges. */
export const HoloCardContent = (props: HoloCardContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "parallax"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.content, local.class)}
      data-slot="holo-card-content"
      data-parallax={local.parallax === false ? "false" : "true"}
      {...rest}
    >
      {local.children}
    </div>
  );
};
