import {
  LightboxCarousel as LightboxCarouselPrimitive,
  LightboxImage as LightboxImagePrimitive,
  useLightboxSlide,
} from "@rivetjs/cdk/lightbox";
import type {
  LightboxCarouselProps as LightboxCarouselPrimitiveProps,
  LightboxImageProps as LightboxImagePrimitiveProps,
  LightboxSlidePdf,
} from "@rivetjs/cdk/lightbox";
import { LightboxEmbed as LightboxEmbedPrimitive } from "@rivetjs/cdk/lightbox/embed";
import { LightboxPdf as LightboxPdfPrimitive } from "@rivetjs/cdk/lightbox/pdf";
import { LightboxVideo as LightboxVideoPrimitive } from "@rivetjs/cdk/lightbox/video";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { FileText, ImageOff, LoaderCircle } from "lucide";

import { join, lightboxSlots } from "./classes.ts";

/** Props of the row of slides, those of `LightboxCarousel` in the cdk. */
export type LightboxSlidesProps = LightboxCarouselPrimitiveProps;

/** Holds the slides and turns from one to the next. Draws each with `LightboxMedia` unless `children` draws it. */
export const LightboxSlides = (props: LightboxSlidesProps): JSX.Element => {
  const slots = lightboxSlots();
  const render = props.children;
  // An attribute: as a child in braces the function would not be called with the slide.
  return (
    <LightboxCarouselPrimitive
      {...props}
      class={join(slots.carousel(), props.class)}
      slideClass={join(slots.slide(), props.slideClass)}
      children={render ?? (() => <LightboxMedia />)}
    />
  ) as JSX.Element;
};

/** Props of a picture, those of `LightboxImage` in the cdk. */
export type LightboxImageProps = LightboxImagePrimitiveProps;

/** Shows the picture of a slide, with a spinner while it loads and an icon when it fails. */
export const LightboxImage = (props: LightboxImageProps): JSX.Element => {
  const slots = lightboxSlots();
  return (
    <LightboxImagePrimitive
      {...props}
      class={join(slots.image(), props.class)}
      placeholderClass={join(slots.placeholder(), props.placeholderClass)}
      loading={props.loading ?? <Icon icon={LoaderCircle} data-slot="lightbox-loading-icon" />}
      error={props.error ?? <Icon icon={ImageOff} data-slot="lightbox-error-icon" />}
    />
  ) as JSX.Element;
};

/** Props of the part that draws a slide by its type. */
export interface LightboxMediaProps {
  /** Shown for a slide of your own type, so not image, video, embed or pdf. */
  fallback?: Content;
}

/** Draws a slide by its type: image, video, embed (loaded only while it is shown) or PDF (in the viewer of the browser). */
export const LightboxMedia = (props: LightboxMediaProps): JSX.Element => {
  const ctx = useLightboxSlide();
  const slots = lightboxSlots();
  const type = ctx?.slide.type ?? "image";
  const fallback = props.fallback;
  if (type === "image") return (<LightboxImage />) as JSX.Element;
  if (type === "video") return (<LightboxVideoPrimitive class={slots.video()} />) as JSX.Element;
  if (type === "embed")
    return (
      <LightboxEmbedPrimitive class={slots.embed()} posterClass={slots.embedPoster()} />
    ) as JSX.Element;
  if (type === "pdf")
    return (
      <LightboxPdfPrimitive
        class={slots.pdf()}
        fallbackClass={slots.pdfFallback()}
        fallback={
          <>
            <Icon icon={FileText} data-slot="lightbox-pdf-icon" />
            <span>{(ctx?.slide as LightboxSlidePdf).title ?? "Open PDF"}</span>
          </>
        }
      />
    ) as JSX.Element;
  return (fallback ?? null) as JSX.Element;
};
