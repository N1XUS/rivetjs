// Behaviour: yet-another-react-lightbox 3.32.2 (MIT, © Igor Danchenko), ported in `@rivetjs/cdk/lightbox`.
import {
  LightboxButton,
  LightboxClose,
  LightboxNext,
  LightboxPrevious,
  LightboxToolbar,
} from "./buttons.tsx";
import type { LightboxButtonProps, LightboxToolbarProps } from "./buttons.tsx";
import { LightboxRoot } from "./root.tsx";
import type { LightboxRootProps } from "./root.tsx";
import { LightboxImage, LightboxMedia, LightboxSlides } from "./slides.tsx";
import type { LightboxImageProps, LightboxMediaProps, LightboxSlidesProps } from "./slides.tsx";

/** Pictures, videos and documents over the page. The extras are exports of their own, so a page loads only those it uses. */
export const Lightbox = Object.assign(LightboxRoot, {
  Root: LightboxRoot,
  Slides: LightboxSlides,
  Media: LightboxMedia,
  Image: LightboxImage,
  Toolbar: LightboxToolbar,
  Button: LightboxButton,
  Close: LightboxClose,
  Previous: LightboxPrevious,
  Next: LightboxNext,
});

/** The props of all parts by name, such as `Lightbox["RootProps"]`. */
export type Lightbox = {
  Props: LightboxRootProps;
  RootProps: LightboxRootProps;
  SlidesProps: LightboxSlidesProps;
  MediaProps: LightboxMediaProps;
  ImageProps: LightboxImageProps;
  ToolbarProps: LightboxToolbarProps;
  ButtonProps: LightboxButtonProps;
};

export type {
  LightboxSlide,
  LightboxSlideCustom,
  LightboxSlideEmbed,
  LightboxSlideImage,
  LightboxSlidePdf,
  LightboxSlideVideo,
  LightboxState,
} from "@rivetjs/cdk/lightbox";
export { lightboxVariants } from "../../../styles/src/components/lightbox/index.ts";
export type { LightboxVariants } from "../../../styles/src/components/lightbox/index.ts";
export * from "./buttons.tsx";
export * from "./plugin-buttons.tsx";
export * from "./plugin-parts.tsx";
export * from "./root.tsx";
export type { LightboxRootProps as LightboxProps } from "./root.tsx";
export * from "./slides.tsx";
