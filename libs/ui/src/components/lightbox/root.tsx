import { Lightbox as LightboxPrimitive } from "@rivetjs/cdk/lightbox";
import type { LightboxProps as LightboxPrimitiveProps } from "@rivetjs/cdk/lightbox";
import { lightboxMotion } from "@rivetjs/cdk/lightbox/motion";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { LightboxVariants } from "../../../styles/src/components/lightbox/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { LightboxClose, LightboxNext, LightboxPrevious, LightboxToolbar } from "./buttons.tsx";
import { join, lightboxSlots } from "./classes.ts";
import { LightboxSlides } from "./slides.tsx";

/** What an app passes to `Lightbox`: slides, what is shown, and how it looks. */
export interface LightboxRootProps extends Omit<
  LightboxPrimitiveProps,
  "overlayClass" | "containerClass" | "motion"
> {
  /** The picture grows out of its small version on the page and goes back into the one of the picture shown last. `false`: a fade. @default true */
  isAnimated?: boolean;
  /** How the page behind the pictures looks. @default "opaque" */
  backdrop?: LightboxVariants["backdrop"];
  /** Added to the classes of the backdrop. */
  backdropClass?: string;
  /** Added to the classes of the container, which is the dialog and takes the gestures. */
  containerClass?: string;
}

/** What stands in a lightbox without children: slides of every kind, a cross and two arrows. */
function LightboxDefaultParts() {
  return (
    <>
      <LightboxSlides />
      <LightboxToolbar>
        <LightboxClose />
      </LightboxToolbar>
      <LightboxPrevious />
      <LightboxNext />
    </>
  );
}

/** Shows pictures, videos and documents over the page. A pull down or a press beside the picture closes it. */
export const LightboxRoot = (props: LightboxRootProps): JSX.Element => {
  portalTheme();
  const slots = lightboxSlots(props.backdrop);
  const [local, rest] = splitLive(props, ["children", "isAnimated"]);
  const children = local.children;
  return (
    <LightboxPrimitive
      {...rest}
      controller={{ closeOnPullDown: true, closeOnBackdropClick: true, ...props.controller }}
      motion={local.isAnimated === false ? undefined : lightboxMotion}
      class={join(slots.base(), props.class)}
      overlayClass={join(slots.backdrop(), props.backdropClass)}
      containerClass={join(slots.container(), props.containerClass)}
      children={children ?? (() => <LightboxDefaultParts />)}
    />
  ) as JSX.Element;
};
