import {
  LightboxButton as LightboxButtonPrimitive,
  LightboxClose as LightboxClosePrimitive,
  LightboxNext as LightboxNextPrimitive,
  LightboxPrevious as LightboxPreviousPrimitive,
  LightboxToolbar as LightboxToolbarPrimitive,
} from "@rivetjs/cdk/lightbox";
import type {
  LightboxButtonProps as LightboxButtonPrimitiveProps,
  LightboxToolbarProps as LightboxToolbarPrimitiveProps,
} from "@rivetjs/cdk/lightbox";
import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronLeft, ChevronRight, X } from "lucide";

import { join, lightboxButtonClass, lightboxSlots } from "./classes.ts";

/** Props of the bar in the upper corner, those of `LightboxToolbar` in the cdk. */
export type LightboxToolbarProps = LightboxToolbarPrimitiveProps;

/** Holds the buttons in the upper corner, over the pictures. */
export const LightboxToolbar = (props: LightboxToolbarProps): JSX.Element =>
  (
    <LightboxToolbarPrimitive {...props} class={join(lightboxSlots().toolbar(), props.class)} />
  ) as JSX.Element;

/** Props of every button over the pictures, those of `LightboxButton` in the cdk. */
export type LightboxButtonProps = LightboxButtonPrimitiveProps;

/** A button of your own that looks like the others over the pictures. */
export const LightboxButton = (props: LightboxButtonProps): JSX.Element =>
  (<LightboxButtonPrimitive {...props} class={lightboxButtonClass(undefined, props.class)} />) as JSX.Element;

/** Closes the lightbox. Shows a cross unless `children` say otherwise. */
export const LightboxClose = (props: LightboxButtonProps): JSX.Element =>
  (
    <LightboxClosePrimitive {...props} class={lightboxButtonClass(undefined, props.class)}>
      {props.children ?? <Icon icon={X} data-slot="lightbox-close-icon" />}
    </LightboxClosePrimitive>
  ) as JSX.Element;

/** Goes one slide back. Shows an arrow unless `children` say otherwise. */
export const LightboxPrevious = (props: LightboxButtonProps): JSX.Element =>
  (
    <LightboxPreviousPrimitive
      {...props}
      class={lightboxButtonClass(lightboxSlots().previous(), props.class)}
    >
      {props.children ?? <Icon icon={ChevronLeft} data-slot="lightbox-previous-icon" />}
    </LightboxPreviousPrimitive>
  ) as JSX.Element;

/** Goes one slide on. Shows an arrow unless `children` say otherwise. */
export const LightboxNext = (props: LightboxButtonProps): JSX.Element =>
  (
    <LightboxNextPrimitive {...props} class={lightboxButtonClass(lightboxSlots().next(), props.class)}>
      {props.children ?? <Icon icon={ChevronRight} data-slot="lightbox-next-icon" />}
    </LightboxNextPrimitive>
  ) as JSX.Element;
