import { LightboxCaptionsToggle as LightboxCaptionsTogglePrimitive } from "@rivetjs/cdk/lightbox/captions";
import type { LightboxCaptionsToggleProps } from "@rivetjs/cdk/lightbox/captions";
import { LightboxDownload as LightboxDownloadPrimitive } from "@rivetjs/cdk/lightbox/download";
import type { LightboxDownloadProps } from "@rivetjs/cdk/lightbox/download";
import { LightboxFullscreen as LightboxFullscreenPrimitive } from "@rivetjs/cdk/lightbox/fullscreen";
import type { LightboxFullscreenProps } from "@rivetjs/cdk/lightbox/fullscreen";
import { LightboxShare as LightboxSharePrimitive } from "@rivetjs/cdk/lightbox/share";
import type { LightboxShareProps } from "@rivetjs/cdk/lightbox/share";
import { LightboxSlideshow as LightboxSlideshowPrimitive } from "@rivetjs/cdk/lightbox/slideshow";
import type { LightboxSlideshowProps } from "@rivetjs/cdk/lightbox/slideshow";
import { LightboxThumbnailsToggle as LightboxThumbnailsTogglePrimitive } from "@rivetjs/cdk/lightbox/thumbnails";
import type { LightboxThumbnailsToggleProps } from "@rivetjs/cdk/lightbox/thumbnails";
import {
  LightboxZoomIn as LightboxZoomInPrimitive,
  LightboxZoomOut as LightboxZoomOutPrimitive,
} from "@rivetjs/cdk/lightbox/zoom";
import type { LightboxZoomButtonProps } from "@rivetjs/cdk/lightbox/zoom";
import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import {
  Captions,
  CaptionsOff,
  Download,
  GalleryThumbnails,
  Maximize,
  Minimize,
  Pause,
  Play,
  Share2,
  ZoomIn,
  ZoomOut,
} from "lucide";

import { lightboxButtonClass } from "./classes.ts";

export { LightboxZoom } from "@rivetjs/cdk/lightbox/zoom";
export type { LightboxZoomButtonProps, LightboxZoomProps } from "@rivetjs/cdk/lightbox/zoom";
export type {
  LightboxCaptionsToggleProps,
  LightboxDownloadProps,
  LightboxFullscreenProps,
  LightboxShareProps,
  LightboxSlideshowProps,
  LightboxThumbnailsToggleProps,
};

/** Makes the picture larger, step by step. Needs `LightboxZoom` in the lightbox. */
export const LightboxZoomIn = (props: LightboxZoomButtonProps): JSX.Element =>
  (
    <LightboxZoomInPrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? <Icon icon={ZoomIn} data-slot="lightbox-zoom-in-icon" />}
    </LightboxZoomInPrimitive>
  ) as JSX.Element;

/** Makes the picture smaller, step by step. Needs `LightboxZoom` in the lightbox. */
export const LightboxZoomOut = (props: LightboxZoomButtonProps): JSX.Element =>
  (
    <LightboxZoomOutPrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? <Icon icon={ZoomOut} data-slot="lightbox-zoom-out-icon" />}
    </LightboxZoomOutPrimitive>
  ) as JSX.Element;

/** Saves the file of the slide that is shown. */
export const LightboxDownload = (props: LightboxDownloadProps): JSX.Element =>
  (
    <LightboxDownloadPrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? <Icon icon={Download} data-slot="lightbox-download-icon" />}
    </LightboxDownloadPrimitive>
  ) as JSX.Element;

/** Opens the share sheet of the device for the slide. Hidden where there is none. */
export const LightboxShare = (props: LightboxShareProps): JSX.Element =>
  (
    <LightboxSharePrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? <Icon icon={Share2} data-slot="lightbox-share-icon" />}
    </LightboxSharePrimitive>
  ) as JSX.Element;

/** Fills the whole screen, and leaves it again. Hidden where that is not possible. */
export const LightboxFullscreen = (props: LightboxFullscreenProps): JSX.Element =>
  (
    <LightboxFullscreenPrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? (
        <>
          <span data-when="off">
            <Icon icon={Maximize} data-slot="lightbox-fullscreen-enter-icon" />
          </span>
          <span data-when="on">
            <Icon icon={Minimize} data-slot="lightbox-fullscreen-exit-icon" />
          </span>
        </>
      )}
    </LightboxFullscreenPrimitive>
  ) as JSX.Element;

/** Lets the slides go on by themselves, and stops them again. */
export const LightboxSlideshow = (props: LightboxSlideshowProps): JSX.Element =>
  (
    <LightboxSlideshowPrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? (
        <>
          <span data-when="off">
            <Icon icon={Play} data-slot="lightbox-play-icon" />
          </span>
          <span data-when="on">
            <Icon icon={Pause} data-slot="lightbox-pause-icon" />
          </span>
        </>
      )}
    </LightboxSlideshowPrimitive>
  ) as JSX.Element;

/** Shows or hides the words of `LightboxCaptions` under the pictures. */
export const LightboxCaptionsToggle = (props: LightboxCaptionsToggleProps): JSX.Element =>
  (
    <LightboxCaptionsTogglePrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? (
        <>
          <span data-when="off">
            <Icon icon={CaptionsOff} data-slot="lightbox-captions-off-icon" />
          </span>
          <span data-when="on">
            <Icon icon={Captions} data-slot="lightbox-captions-icon" />
          </span>
        </>
      )}
    </LightboxCaptionsTogglePrimitive>
  ) as JSX.Element;

/** Shows or hides the strip of `LightboxThumbnails`, to give the picture more room. */
export const LightboxThumbnailsToggle = (props: LightboxThumbnailsToggleProps): JSX.Element =>
  (
    <LightboxThumbnailsTogglePrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? <Icon icon={GalleryThumbnails} data-slot="lightbox-thumbnails-icon" />}
    </LightboxThumbnailsTogglePrimitive>
  ) as JSX.Element;
