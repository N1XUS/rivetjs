// Ported from HeroUI v3.2.6 packages/react/src/components/alert-dialog/alert-dialog.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Dialog as DialogPrimitive } from "@rivetjs/cdk/dialog";
import type { DialogProps as DialogPrimitiveProps } from "@rivetjs/cdk/dialog";
import { ModalOverlay as ModalOverlayPrimitive, Modal as ModalPrimitive } from "@rivetjs/cdk/modal";
import type { ModalOverlayProps, ModalRenderProps } from "@rivetjs/cdk/modal";
import { attachDialogMotion } from "@rivetjs/cdk/modal/motion";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { AlertDialogVariants } from "../../../styles/src/components/alert-dialog/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderChildren, renderClass, splitLive } from "../../utils/live.tsx";
import { overlayMotion } from "../../utils/overlay-motion.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { AlertDialogContext, slotsOf, variantSlots } from "./context.ts";
import type { AlertDialogPlacement } from "./context.ts";

/** Props of the layer over the page, which also knows how the dialog closes. */
export interface AlertDialogBackdropProps extends Omit<ModalOverlayProps, "motion"> {
  /**
   * The dialog comes out of what was pressed and goes back into it; opened by code it rises a little.
   * `false`: a fade, as styles alone can do it. Your own CSS animation or transition on a part wins. Read
   * once.
   * @default true
   */
  isAnimated?: boolean;
  /** How the page behind looks: darkened, blurred or as it was. @default "opaque" */
  variant?: AlertDialogVariants["variant"];
  /**
   * Closes the dialog when the user interacts outside of it. Off, because the question wants an answer.
   * @default false
   */
  isDismissable?: boolean;
  /** Keeps the Escape key from closing the dialog. On, because the question wants an answer. @default true */
  isKeyboardDismissDisabled?: boolean;
}

/** The layer over the page. It keeps people from using the page until the question is answered. */
export const AlertDialogBackdrop = (props: AlertDialogBackdropProps): JSX.Element => {
  overlayMotion();
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isAnimated",
    "isDismissable",
    "isKeyboardDismissDisabled",
    "onClick",
    "variant",
  ]);
  /** Our class and the one of the app, which may depend on the state of the layer. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, variantSlots({ variant: local.variant }).backdrop()) as
      string | ((v: ModalRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: ModalRenderProps) => renderClass(classOf(), values)
    : classOf();
  const onClick = local.onClick as ((event: MouseEvent) => void) | undefined;
  const motion = local.isAnimated === false ? undefined : attachDialogMotion;

  return (
    <ModalOverlayPrimitive
      class={cls as never}
      data-slot="alert-dialog-backdrop"
      isDismissable={local.isDismissable ?? false}
      isKeyboardDismissDisabled={local.isKeyboardDismissDisabled ?? true}
      onClick={(event: MouseEvent) => {
        event.stopPropagation();
        onClick?.(event);
      }}
      {...rest}
      motion={motion}
    >
      {local.children}
    </ModalOverlayPrimitive>
  );
};

/** Props of the box that places the dialog in the window. */
export interface AlertDialogContainerProps extends Omit<
  ModalOverlayProps,
  "motion" | Exclude<keyof AlertDialogBackdropProps, "children" | "class">
> {
  /** Where the dialog stands in the window. @default "auto" */
  placement?: AlertDialogPlacement;
  /** The size of the dialog, from a small one to the whole window. @default "md" */
  size?: AlertDialogVariants["size"];
}

/** The box that places the dialog in the window and gives it its size. */
export const AlertDialogContainer = (props: AlertDialogContainerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "placement", "size"]);
  const placement = local.placement ?? "auto";
  /** Our class and the one of the app, which may depend on the state of the box. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, variantSlots({ size: local.size }).container()) as
      string | ((v: ModalRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "size"])
    ? (values: ModalRenderProps) => renderClass(classOf(), values)
    : classOf();
  const updated: AlertDialogContext = { inAlertDialog: true, placement, size: local.size };

  return (
    <ModalPrimitive
      class={cls as never}
      data-placement={placement}
      data-slot="alert-dialog-container"
      {...rest}
    >
      {(renderProps: ModalRenderProps) => (
        <Provider token={AlertDialogContext} value={updated}>
          {renderChildren(local.children, renderProps)}
        </Provider>
      )}
    </ModalPrimitive>
  );
};

/** Props of the dialog, the surface with the question. */
export type AlertDialogDialogProps = Omit<DialogPrimitiveProps, "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The surface with the question. Screen readers read it out as something urgent. */
export const AlertDialogDialog = (props: AlertDialogDialogProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AlertDialogContext);
  /** The class of the dialog, ours and the app's together. */
  const classOf = () => composeSlotClassName(slotsOf(context)?.dialog, local.class) ?? "";
  const cls = hasLiveProp(local, ["class"]) ? () => classOf() : classOf();

  return (
    <DialogPrimitive
      class={cls as never}
      data-placement={context.placement}
      data-slot="alert-dialog-dialog"
      role="alertdialog"
      {...rest}
    >
      {local.children}
    </DialogPrimitive>
  );
};
