// Ported from HeroUI v3.2.6 packages/react/src/components/drawer/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { DrawerBackdrop, DrawerContainer, DrawerContent, DrawerDialog } from "./layers.tsx";
import {
  DrawerBody,
  DrawerCloseTrigger,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerHeading,
} from "./parts.tsx";
import type {
  DrawerBackdropProps,
  DrawerCloseTriggerProps,
  DrawerContainerProps,
  DrawerContentProps,
  DrawerDialogProps,
  DrawerHeadingProps,
  DrawerPartDivProps,
  DrawerRootProps,
  DrawerTriggerProps,
} from "./props.ts";
import { DrawerRoot, DrawerTrigger } from "./root.tsx";

/** A dialog that slides in from one side of the window and can be pushed back out. */
export const Drawer = Object.assign(DrawerRoot, {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Backdrop: DrawerBackdrop,
  Container: DrawerContainer,
  Content: DrawerContent,
  Dialog: DrawerDialog,
  Header: DrawerHeader,
  Heading: DrawerHeading,
  Body: DrawerBody,
  Footer: DrawerFooter,
  Handle: DrawerHandle,
  CloseTrigger: DrawerCloseTrigger,
});

/** The props of all parts by name, such as `Drawer["ContentProps"]`. */
export type Drawer = {
  Props: DrawerRootProps;
  RootProps: DrawerRootProps;
  TriggerProps: DrawerTriggerProps;
  BackdropProps: DrawerBackdropProps;
  ContainerProps: DrawerContainerProps;
  ContentProps: DrawerContentProps;
  DialogProps: DrawerDialogProps;
  HeaderProps: DrawerPartDivProps;
  HeadingProps: DrawerHeadingProps;
  BodyProps: DrawerPartDivProps;
  FooterProps: DrawerPartDivProps;
  HandleProps: DrawerPartDivProps;
  CloseTriggerProps: DrawerCloseTriggerProps;
};

export {
  DrawerRoot,
  DrawerTrigger,
  DrawerBackdrop,
  DrawerContainer,
  DrawerContent,
  DrawerDialog,
  DrawerHeader,
  DrawerHeading,
  DrawerBody,
  DrawerFooter,
  DrawerHandle,
  DrawerCloseTrigger,
};

export type {
  DrawerRootProps,
  DrawerRootProps as DrawerProps,
  DrawerTriggerProps,
  DrawerBackdropProps,
  DrawerContainerProps,
  DrawerContentProps,
  DrawerDialogProps,
  DrawerHeaderProps,
  DrawerHeadingProps,
  DrawerBodyProps,
  DrawerFooterProps,
  DrawerHandleProps,
  DrawerCloseTriggerProps,
} from "./props.ts";

export { drawerVariants } from "../../../styles/src/components/drawer/index.ts";

export type { DrawerVariants } from "../../../styles/src/components/drawer/index.ts";
