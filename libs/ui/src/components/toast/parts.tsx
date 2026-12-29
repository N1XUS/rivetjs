// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Text as TextPrimitive } from "@rivetjs/cdk/text";
import type { TextProps as TextPrimitiveProps } from "@rivetjs/cdk/text";
import { UNSTABLE_ToastContent as ToastContentPrimitive } from "@rivetjs/cdk/toast";
import type { ToastContentProps as ToastContentPrimitiveProps } from "@rivetjs/cdk/toast";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { Button } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { CloseButton } from "../close-button/index.ts";
import type { CloseButtonRootProps } from "../close-button/index.ts";
import { slotsOf, ToastContext } from "./context.ts";

// @rivet-class-resolvers slotsOf

/** A `class` that depends on the state of a button. */
type ButtonClass = string | ((values: never) => string);

/** Props of the block with the words of a toast. */
export interface ToastContentProps extends ToastContentPrimitiveProps {}

/** Holds title and description, between indicator and buttons. */
export const ToastContent = (props: ToastContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ToastContext);
  return (
    <ToastContentPrimitive
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.content, local.class)}
      data-slot="toast-content"
    >
      {local.children}
    </ToastContentPrimitive>
  );
};

/** Props of the first line of a toast. */
export interface ToastTitleProps extends TextPrimitiveProps {}

/** The message itself. It names the toast for screen readers. */
export const ToastTitle = (props: ToastTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ToastContext);
  return (
    <TextPrimitive
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.title, local.class)}
      data-slot="toast-title"
      slot="title"
    >
      {local.children}
    </TextPrimitive>
  );
};

/** Props of the quieter words below the title. */
export interface ToastDescriptionProps extends TextPrimitiveProps {}

/** More words below the title. They describe the toast for screen readers. */
export const ToastDescription = (props: ToastDescriptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ToastContext);
  return (
    <TextPrimitive
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.description, local.class)}
      data-slot="toast-description"
      slot="description"
    >
      {local.children}
    </TextPrimitive>
  );
};

/** Props of the button that dismisses a toast. */
export interface ToastCloseButtonProps extends CloseButtonRootProps {}

/** Dismisses the toast that it stands in. */
export const ToastCloseButton = (props: ToastCloseButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(ToastContext);
  /** Our classes, in a function of this file: the build cannot see that an imported one takes no class. */
  const slots = () => slotsOf(context);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () => composeTwRenderProps(local.class as never, slots()?.close()) as ButtonClass;
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();
  return <CloseButton {...rest} class={cls as never} data-slot="toast-close" slot="close" />;
};

/** Props of the button for what the app offers to do, such as undo. */
export interface ToastActionButtonProps extends ButtonRootProps {}

/** A button of the app in a toast. It does not dismiss the toast by itself. */
export const ToastActionButton = (props: ToastActionButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ToastContext);
  /** Our classes, in a function of this file: the build cannot see that an imported one takes no class. */
  const slots = () => slotsOf(context);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () => composeTwRenderProps(local.class as never, slots()?.action()) as ButtonClass;
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();
  return (
    <Button {...rest} class={cls as never} data-slot="toast-action-button">
      {local.children}
    </Button>
  );
};
