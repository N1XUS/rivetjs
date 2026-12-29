import { SheetDialog } from "./dialog.tsx";
import { SheetBackdrop, SheetContent } from "./layers.tsx";
import {
  SheetBody,
  SheetClose,
  SheetCloseTrigger,
  SheetFooter,
  SheetHandle,
  SheetHeader,
  SheetHeading,
} from "./parts.tsx";
import type {
  SheetBackdropProps,
  SheetCloseProps,
  SheetCloseTriggerProps,
  SheetContentProps,
  SheetDialogProps,
  SheetHandleProps,
  SheetHeadingProps,
  SheetPartDivProps,
  SheetRootProps,
  SheetTriggerProps,
} from "./props.ts";
import { SheetNestedRoot, SheetRoot, SheetTrigger } from "./root.tsx";

/** A panel at one edge of the window that a finger can move to snap points or push out. */
export const Sheet = Object.assign(SheetRoot, {
  Root: SheetRoot,
  NestedRoot: SheetNestedRoot,
  Trigger: SheetTrigger,
  Backdrop: SheetBackdrop,
  Content: SheetContent,
  Dialog: SheetDialog,
  Handle: SheetHandle,
  CloseTrigger: SheetCloseTrigger,
  Header: SheetHeader,
  Heading: SheetHeading,
  Body: SheetBody,
  Footer: SheetFooter,
  Close: SheetClose,
});

/** The props of all parts by name, such as `Sheet["RootProps"]`. */
export type Sheet = {
  Props: SheetRootProps;
  RootProps: SheetRootProps;
  NestedRootProps: Omit<SheetRootProps, "isNested">;
  TriggerProps: SheetTriggerProps;
  BackdropProps: SheetBackdropProps;
  ContentProps: SheetContentProps;
  DialogProps: SheetDialogProps;
  HandleProps: SheetHandleProps;
  CloseTriggerProps: SheetCloseTriggerProps;
  HeaderProps: SheetPartDivProps;
  HeadingProps: SheetHeadingProps;
  BodyProps: SheetPartDivProps;
  FooterProps: SheetPartDivProps;
  CloseProps: SheetCloseProps;
};

export {
  SheetRoot,
  SheetNestedRoot,
  SheetTrigger,
  SheetBackdrop,
  SheetContent,
  SheetDialog,
  SheetHandle,
  SheetCloseTrigger,
  SheetHeader,
  SheetHeading,
  SheetBody,
  SheetFooter,
  SheetClose,
};

export type {
  SheetRootProps,
  SheetRootProps as SheetProps,
  SheetTriggerProps,
  SheetBackdropProps,
  SheetContentProps,
  SheetDialogProps,
  SheetHandleProps,
  SheetCloseTriggerProps,
  SheetHeaderProps,
  SheetHeadingProps,
  SheetBodyProps,
  SheetFooterProps,
  SheetCloseProps,
} from "./props.ts";
export type { SheetPlacement, SheetSnapPoint } from "./sheet-state.ts";

export { sheetVariants } from "../../../styles/src/components/sheet/index.ts";

export type { SheetVariants } from "../../../styles/src/components/sheet/index.ts";
