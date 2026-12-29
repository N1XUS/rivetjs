import { LightboxCaptions as LightboxCaptionsPrimitive } from "@rivetjs/cdk/lightbox/captions";
import type { LightboxCaptionsProps as LightboxCaptionsPrimitiveProps } from "@rivetjs/cdk/lightbox/captions";
import { LightboxCounter as LightboxCounterPrimitive } from "@rivetjs/cdk/lightbox/counter";
import type { LightboxCounterProps } from "@rivetjs/cdk/lightbox/counter";
import { LightboxInline as LightboxInlinePrimitive } from "@rivetjs/cdk/lightbox/inline";
import type { LightboxInlineProps as LightboxInlinePrimitiveProps } from "@rivetjs/cdk/lightbox/inline";
import { LightboxThumbnails as LightboxThumbnailsPrimitive } from "@rivetjs/cdk/lightbox/thumbnails";
import type { LightboxThumbnailsProps as LightboxThumbnailsPrimitiveProps } from "@rivetjs/cdk/lightbox/thumbnails";
import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { FileText, Film, Image as ImageIcon, LoaderCircle, Play } from "lucide";

import { moveValue } from "../../utils/value-motion.ts";
import { LightboxNext, LightboxPrevious } from "./buttons.tsx";
import { join, lightboxSlots } from "./classes.ts";
import { LightboxSlides } from "./slides.tsx";

export type { LightboxCounterProps };

/** `2 / 6`; the numbers change in place, and a circle stands beside them while a picture is slow. */
export const LightboxCounter = (props: LightboxCounterProps): JSX.Element =>
  (
    <LightboxCounterPrimitive
      {...props}
      class={join(lightboxSlots().counter(), props.class)}
      loading={props.loading ?? <Icon icon={LoaderCircle} data-slot="lightbox-slow-icon" />}
      motion={props.motion ?? moveValue}
    />
  ) as JSX.Element;

/** Props of the words under a picture, those of `LightboxCaptions` in the cdk. */
export type LightboxCaptionsProps = LightboxCaptionsPrimitiveProps;

/** Shows title and description of the slide under its picture. */
export const LightboxCaptions = (props: LightboxCaptionsProps): JSX.Element => {
  const slots = lightboxSlots();
  return (
    <LightboxCaptionsPrimitive
      {...props}
      class={join(slots.captions(), props.class)}
      titleClass={join(slots.captionsTitle(), props.titleClass)}
      descriptionClass={join(slots.captionsDescription(), props.descriptionClass)}
    />
  ) as JSX.Element;
};

/** Stands for a slide without a picture, by its type. Every other type gets the sign for a picture. */
const TYPE_ICONS: Partial<Record<string, typeof ImageIcon>> = { video: Film, embed: Play, pdf: FileText };

/** Props of the strip of small pictures, those of `LightboxThumbnails` in the cdk. */
export type LightboxThumbnailsProps = LightboxThumbnailsPrimitiveProps;

/** Shows all slides as small pictures to choose from. One without a picture shows an icon, unless `children` draws it. */
export const LightboxThumbnails = (props: LightboxThumbnailsProps): JSX.Element => {
  const slots = lightboxSlots();
  const icon = slots.thumbnailIcon();
  const render = props.children;
  return (
    <LightboxThumbnailsPrimitive
      {...props}
      class={join(slots.thumbnails(), props.class)}
      thumbnailClass={join(slots.thumbnail(), props.thumbnailClass)}
      children={
        render ??
        ((slide) => (
          <Icon
            icon={(slide.type && TYPE_ICONS[slide.type]) || ImageIcon}
            class={icon}
            data-slot="lightbox-thumbnail-icon"
          />
        ))
      }
    />
  ) as JSX.Element;
};

/** Props of a lightbox in the page, those of `LightboxInline` in the cdk. */
export type LightboxInlineProps = LightboxInlinePrimitiveProps;

/** What stands in a lightbox in the page without children: slides and two arrows. */
function LightboxInlineDefaultParts() {
  return (
    <>
      <LightboxSlides />
      <LightboxPrevious />
      <LightboxNext />
    </>
  );
}

/** A lightbox that stands in the page, not over it. Give it a size with `class` or `style`. */
export const LightboxInline = (props: LightboxInlineProps): JSX.Element => {
  const slots = lightboxSlots();
  const children = props.children;
  return (
    <LightboxInlinePrimitive
      {...props}
      class={join(slots.inline(), props.class)}
      containerClass={join(slots.container(), props.containerClass)}
      children={children ?? (() => <LightboxInlineDefaultParts />)}
    />
  ) as JSX.Element;
};
