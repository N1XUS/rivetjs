// Ported from HeroUI v3.2.6 packages/react/src/components/modal/modal.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { DialogProps, DialogRenderProps, DialogTriggerProps } from "@rivetjs/cdk/dialog";
import type { HeadingProps } from "@rivetjs/cdk/heading";
import type { ModalOverlayProps } from "@rivetjs/cdk/modal";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ModalVariants } from "../../../styles/src/components/modal/index.ts";
import type { UseOverlayStateReturn } from "../../hooks/use-overlay-state.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import type { CloseButtonRootProps } from "../close-button/index.ts";
import type { ModalPlacement } from "./context.ts";

/** The names of all HTML and SVG elements, one of which a part can be drawn as. */
type Tag = keyof JSX.IntrinsicElements;

/** Props of the root, which holds what opens the modal and the modal itself. */
export interface ModalRootProps extends DialogTriggerProps {
  /** The state from `useOverlayState()`, to open and close the modal from anywhere. */
  state?: UseOverlayStateReturn;
}

/** Props that all plain parts share, whatever element they are drawn as. */
export interface ModalPartProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** What stands in this part, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a plain part that is drawn as a `div`, the default. */
export type ModalPartDivProps = ModalPartProps & Omit<JSX.IntrinsicElements["div"], keyof ModalPartProps>;

/** Props of the element that opens the modal. */
export interface ModalTriggerProps<E extends Tag = "div"> extends ModalPartProps<E> {}

/** Props of the trigger that is drawn as a `div`, the default. */
export type ModalTriggerDivProps = ModalTriggerProps &
  Omit<JSX.IntrinsicElements["div"], keyof ModalTriggerProps>;

/** Props of the layer over the page, which also knows how the modal closes. */
export interface ModalBackdropProps extends Omit<ModalOverlayProps, "motion"> {
  /**
   * The dialog comes out of what was pressed and goes back into it; opened by code it rises a little. `false`: a fade, as styles alone can
   * do it. Your own CSS animation or transition on a part wins. Read once.
   * @default true
   */
  isAnimated?: boolean;
  /** How the page behind looks: darkened, blurred or as it was. @default "opaque" */
  variant?: ModalVariants["variant"];
  /**
   * Whether to close the modal when the user interacts outside it.
   * @default true
   */
  isDismissable?: boolean;
}

/** Props of the box that places the dialog in the window. */
export interface ModalContainerProps extends Omit<
  ModalOverlayProps,
  "motion" | Exclude<keyof ModalBackdropProps, "children" | "class">
> {
  /** Where the dialog stands in the window. @default "auto" */
  placement?: ModalPlacement;
  /** Scrolls the body inside the dialog, or the dialog as a whole. @default "inside" */
  scroll?: ModalVariants["scroll"];
  /** The size of the dialog, from a small one to the whole window. @default "md" */
  size?: ModalVariants["size"];
}

/** Props of the dialog, the surface with the content. */
export type ModalDialogProps = Omit<DialogProps, "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props that `Modal.Content` hands on to its backdrop. */
export const BACKDROP_KEYS = [
  "isOpen",
  "defaultOpen",
  "onOpenChange",
  "isDismissable",
  "isKeyboardDismissDisabled",
  "shouldCloseOnInteractOutside",
  "isAnimated",
  "origin",
] as const;

/** Props of backdrop, container and dialog in one part. */
export type ModalContentProps = Omit<ModalDialogProps, "children"> &
  Pick<ModalBackdropProps, (typeof BACKDROP_KEYS)[number]> & {
    /** How the page behind looks: darkened, blurred or as it was. @default "opaque" */
    backdrop?: ModalVariants["variant"];
    /** Puts a `Modal.CloseTrigger` before the content. @default true */
    closeButton?: boolean;
    /** Where the dialog stands in the window. @default "auto" */
    placement?: ModalPlacement;
    /** Scrolls the body inside the dialog, or the dialog as a whole. @default "inside" */
    scroll?: ModalVariants["scroll"];
    /** The size of the dialog, from a small one to the whole window. @default "md" */
    size?: ModalVariants["size"];
    /** The parts in the dialog, or a function that gets `close` and returns them. */
    children?: Content | ((opts: DialogRenderProps) => Content);
  };

/** Props of the block at the top. A plain text in it becomes the heading. */
export type ModalHeaderProps<E extends Tag = "div"> = ModalPartProps<E>;

/** Props of the block between header and footer, the one that can scroll. */
export type ModalBodyProps<E extends Tag = "div"> = ModalPartProps<E>;

/** Props of the block at the bottom, where the buttons stand. */
export type ModalFooterProps<E extends Tag = "div"> = ModalPartProps<E>;

/** Props of the round field for an icon in the header. */
export type ModalIconProps<E extends Tag = "div"> = ModalPartProps<E>;

/** Props of the heading, which also names the dialog for screen readers. */
export type ModalHeadingProps = HeadingProps & {};

/** Props of the button that closes the modal. */
export type ModalCloseTriggerProps = CloseButtonRootProps & {
  /** An icon or a word of yours. @default a cross */
  children?: Content;
};
