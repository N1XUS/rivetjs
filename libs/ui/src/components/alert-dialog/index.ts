// Ported from HeroUI v3.2.6 packages/react/src/components/alert-dialog/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { AlertDialogBackdrop, AlertDialogContainer, AlertDialogDialog } from "./layers.tsx";
import {
  AlertDialogBody,
  AlertDialogCloseTrigger,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogHeading,
  AlertDialogIcon,
} from "./parts.tsx";
import { AlertDialogRoot, AlertDialogTrigger } from "./root.tsx";
import type {
  AlertDialogBackdropProps,
  AlertDialogContainerProps,
  AlertDialogDialogProps,
} from "./layers.tsx";
import type {
  AlertDialogBodyProps,
  AlertDialogCloseTriggerProps,
  AlertDialogFooterProps,
  AlertDialogHeaderProps,
  AlertDialogHeadingProps,
  AlertDialogIconDivProps,
} from "./parts.tsx";
import type { AlertDialogRootProps, AlertDialogTriggerProps } from "./root.tsx";

/** A dialog over the page with a question that has to be answered before the user goes on. */
export const AlertDialog = Object.assign(AlertDialogRoot, {
  Root: AlertDialogRoot,
  Trigger: AlertDialogTrigger,
  Backdrop: AlertDialogBackdrop,
  Container: AlertDialogContainer,
  Dialog: AlertDialogDialog,
  Header: AlertDialogHeader,
  Heading: AlertDialogHeading,
  Body: AlertDialogBody,
  Footer: AlertDialogFooter,
  Icon: AlertDialogIcon,
  CloseTrigger: AlertDialogCloseTrigger,
});

/** The props of all parts by name, such as `AlertDialog["IconProps"]`. */
export type AlertDialog = {
  Props: AlertDialogRootProps;
  RootProps: AlertDialogRootProps;
  TriggerProps: AlertDialogTriggerProps;
  BackdropProps: AlertDialogBackdropProps;
  ContainerProps: AlertDialogContainerProps;
  DialogProps: AlertDialogDialogProps;
  HeaderProps: AlertDialogHeaderProps;
  HeadingProps: AlertDialogHeadingProps;
  BodyProps: AlertDialogBodyProps;
  FooterProps: AlertDialogFooterProps;
  IconProps: AlertDialogIconDivProps;
  CloseTriggerProps: AlertDialogCloseTriggerProps;
};

export {
  AlertDialogRoot,
  AlertDialogTrigger,
  AlertDialogBackdrop,
  AlertDialogContainer,
  AlertDialogDialog,
  AlertDialogHeader,
  AlertDialogHeading,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogIcon,
  AlertDialogCloseTrigger,
};

export type {
  AlertDialogRootProps,
  AlertDialogRootProps as AlertDialogProps,
  AlertDialogTriggerProps,
} from "./root.tsx";
export type {
  AlertDialogBackdropProps,
  AlertDialogContainerProps,
  AlertDialogDialogProps,
} from "./layers.tsx";
export type {
  AlertDialogHeaderProps,
  AlertDialogHeadingProps,
  AlertDialogBodyProps,
  AlertDialogFooterProps,
  AlertDialogIconProps,
  AlertDialogCloseTriggerProps,
} from "./parts.tsx";

export { alertDialogVariants } from "../../../styles/src/components/alert-dialog/index.ts";

export type { AlertDialogVariants } from "../../../styles/src/components/alert-dialog/index.ts";
