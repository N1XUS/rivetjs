// Ported from HeroUI v3.2.6 packages/react/src/components/drawer/drawer.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { ButtonProps } from "@rivetjs/cdk/button";
import type { DialogProps, DialogRenderProps, DialogTriggerProps } from "@rivetjs/cdk/dialog";
import type { HeadingProps } from "@rivetjs/cdk/heading";
import type { ModalOverlayProps } from "@rivetjs/cdk/modal";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { DrawerVariants } from "../../../styles/src/components/drawer/index.ts";
import type { UseOverlayStateReturn } from "../../hooks/use-overlay-state.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import type { CloseButtonRootProps } from "../close-button/index.ts";
import type { DrawerPlacement } from "./drag.ts";

/** The names of all HTML and SVG elements, one of which a part can be drawn as. */
type Tag = keyof JSX.IntrinsicElements;

/** Props of the root, which holds what opens the drawer and the drawer itself. */
export interface DrawerRootProps extends DialogTriggerProps {
  /** The state from `useOverlayState()`, to open and close the drawer from anywhere. */
  state?: UseOverlayStateReturn;
  /** The side the drawer slides in from. Read once; a `placement` on `Drawer.Container` wins. @default "bottom" */
  placement?: DrawerPlacement;
}

/** Props of the button that opens the drawer. */
export type DrawerTriggerProps = ButtonProps & {};

/** Props of the layer over the page, which also knows how the drawer closes. */
export interface DrawerBackdropProps extends ModalOverlayProps {
  /** How the page behind looks: darkened, blurred or as it was. @default "opaque" */
  variant?: DrawerVariants["variant"];
  /**
   * Whether to close the drawer when the user interacts outside it. `false` also keeps it from being dragged away.
   * @default true
   */
  isDismissable?: boolean;
}

/** Props of the box that slides in from one side. */
export interface DrawerContainerProps extends Omit<
  ModalOverlayProps,
  Exclude<keyof DrawerBackdropProps, "children" | "class">
> {
  /** The side the drawer slides in from. @default the one of the root, or "bottom" */
  placement?: DrawerPlacement;
}

/** Props of the dialog, the surface with the content. */
export type DrawerDialogProps = Omit<DialogProps, "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props that `Drawer.Content` hands on to its backdrop. */
export const BACKDROP_KEYS = [
  "isOpen",
  "defaultOpen",
  "onOpenChange",
  "isDismissable",
  "isKeyboardDismissDisabled",
  "shouldCloseOnInteractOutside",
] as const;

/** Props of backdrop, container and dialog in one part. */
export type DrawerContentProps = Omit<DrawerDialogProps, "children"> &
  Pick<DrawerBackdropProps, (typeof BACKDROP_KEYS)[number]> & {
    /** How the page behind looks: darkened, blurred or as it was. @default "opaque" */
    backdrop?: DrawerVariants["variant"];
    /** Puts a `Drawer.CloseTrigger` before the content. @default true */
    closeButton?: boolean;
    /** The side the drawer slides in from. @default the one of the root, or "bottom" */
    placement?: DrawerPlacement;
    /** The parts in the dialog, or a function that gets `close` and returns them. */
    children?: Content | ((opts: DialogRenderProps) => Content);
  };

/** Props that all plain parts share, whatever element they are drawn as. */
export interface DrawerPartProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** What stands in this part, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a plain part that is drawn as a `div`, the default. */
export type DrawerPartDivProps = DrawerPartProps & Omit<JSX.IntrinsicElements["div"], keyof DrawerPartProps>;

/** Props of the block at the top. A plain text in it becomes the heading. */
export type DrawerHeaderProps<E extends Tag = "div"> = DrawerPartProps<E>;

/** Props of the block between header and footer, the one that scrolls. */
export type DrawerBodyProps<E extends Tag = "div"> = DrawerPartProps<E>;

/** Props of the block at the bottom, where the buttons stand. */
export type DrawerFooterProps<E extends Tag = "div"> = DrawerPartProps<E>;

/** Props of the bar that shows that the drawer can be moved. */
export type DrawerHandleProps<E extends Tag = "div"> = DrawerPartProps<E>;

/** Props of the heading, which also names the dialog for screen readers. */
export type DrawerHeadingProps = HeadingProps & {};

/** Props of the button that closes the drawer. */
export type DrawerCloseTriggerProps = CloseButtonRootProps & {
  /** An icon or a word of yours. @default a cross */
  children?: Content;
};
