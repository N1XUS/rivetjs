import type { ButtonProps } from "@rivetjs/cdk/button";
import type { DialogProps, DialogTriggerProps } from "@rivetjs/cdk/dialog";
import type { HeadingProps } from "@rivetjs/cdk/heading";
import type { ModalOverlayProps } from "@rivetjs/cdk/modal";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SheetVariants } from "../../../styles/src/components/sheet/index.ts";
import type { UseOverlayStateReturn } from "../../hooks/use-overlay-state.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import type { CloseButtonRootProps } from "../close-button/index.ts";
import type { SheetOptions } from "./sheet-state.ts";

/** The names of all HTML and SVG elements, one of which a part can be drawn as. */
type Tag = keyof JSX.IntrinsicElements;

/** Props of the root, which holds what opens the sheet and the sheet itself. */
export interface SheetRootProps extends DialogTriggerProps, SheetOptions {
  /** `useOverlayState()` result (controlled open state). */
  state?: UseOverlayStateReturn;
  /** Nested in another sheet: the parent steps back while this one is open (`Sheet.NestedRoot` sets it). @default false */
  isNested?: boolean;
  /** Called after the sheet closed (any reason). */
  onClose?: () => void;
}

/** Props of the button that opens the sheet. */
export type SheetTriggerProps = ButtonProps & {};

/** Props of a button in the sheet that closes it. */
export type SheetCloseProps = ButtonProps & {};

/** Props that the root decides, so the backdrop does not take them. */
type OwnedByRoot = "isDismissable" | "isKeyboardDismissDisabled" | "isOpen" | "defaultOpen" | "onOpenChange";

/** Props of the layer over the page. A sheet with `isModal={false}` has none. */
export interface SheetBackdropProps extends Omit<ModalOverlayProps, OwnedByRoot> {
  /** How the page behind looks: darkened, blurred or as it was. @default "opaque" */
  variant?: SheetVariants["variant"];
}

/** Props of the box at the edge of the window that slides in. */
export type SheetContentProps = Omit<SheetBackdropProps, "variant">;

/** Props of the dialog, the surface that a finger can move. */
export type SheetDialogProps = Omit<DialogProps, "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props that all plain parts share, whatever element they are drawn as. */
export interface SheetPartProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** What stands in this part, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a plain part that is drawn as a `div`, the default. */
export type SheetPartDivProps = SheetPartProps & Omit<JSX.IntrinsicElements["div"], keyof SheetPartProps>;

/** Props of the block at the top of the sheet. */
export type SheetHeaderProps<E extends Tag = "div"> = SheetPartProps<E>;

/** Props of the block between header and footer, the one that scrolls. */
export type SheetBodyProps<E extends Tag = "div"> = SheetPartProps<E>;

/** Props of the block at the bottom, where the buttons stand. */
export type SheetFooterProps<E extends Tag = "div"> = SheetPartProps<E>;

/** Props of the bar that shows that the sheet can be moved. */
export type SheetHandleProps<E extends Tag = "div"> = SheetPartProps<E> & {
  /** A press does not cycle through the snap points. @default false */
  preventCycle?: boolean;
};

/** Props of the heading, which also names the dialog for screen readers. */
export type SheetHeadingProps = HeadingProps & {};

/** Props of the round button that closes the sheet. */
export type SheetCloseTriggerProps = CloseButtonRootProps & {
  /** An icon or a word of yours. @default a cross */
  children?: Content;
};
