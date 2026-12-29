// Ported from HeroUI v3.2.6 packages/react/src/components/modal/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ModalBackdrop, ModalContainer, ModalContent, ModalDialog } from "./layers.tsx";
import { ModalBody, ModalCloseTrigger, ModalFooter, ModalHeader, ModalHeading, ModalIcon } from "./parts.tsx";
import type {
  ModalBackdropProps,
  ModalCloseTriggerProps,
  ModalContainerProps,
  ModalContentProps,
  ModalDialogProps,
  ModalHeadingProps,
  ModalPartDivProps,
  ModalRootProps,
  ModalTriggerDivProps,
} from "./props.ts";
import { ModalRoot, ModalTrigger } from "./root.tsx";

/** A dialog over the page that has to be answered or closed first. */
export const Modal = Object.assign(ModalRoot, {
  Root: ModalRoot,
  Trigger: ModalTrigger,
  Backdrop: ModalBackdrop,
  Container: ModalContainer,
  Dialog: ModalDialog,
  Content: ModalContent,
  Header: ModalHeader,
  Icon: ModalIcon,
  Heading: ModalHeading,
  Body: ModalBody,
  Footer: ModalFooter,
  CloseTrigger: ModalCloseTrigger,
});

/** The props of all parts by name, such as `Modal["ContentProps"]`. */
export type Modal = {
  Props: ModalRootProps;
  RootProps: ModalRootProps;
  TriggerProps: ModalTriggerDivProps;
  BackdropProps: ModalBackdropProps;
  ContainerProps: ModalContainerProps;
  DialogProps: ModalDialogProps;
  ContentProps: ModalContentProps;
  HeaderProps: ModalPartDivProps;
  IconProps: ModalPartDivProps;
  HeadingProps: ModalHeadingProps;
  BodyProps: ModalPartDivProps;
  FooterProps: ModalPartDivProps;
  CloseTriggerProps: ModalCloseTriggerProps;
};

export {
  ModalRoot,
  ModalTrigger,
  ModalBackdrop,
  ModalContainer,
  ModalDialog,
  ModalContent,
  ModalHeader,
  ModalIcon,
  ModalHeading,
  ModalBody,
  ModalFooter,
  ModalCloseTrigger,
};

export type {
  ModalRootProps,
  ModalRootProps as ModalProps,
  ModalTriggerProps,
  ModalBackdropProps,
  ModalContainerProps,
  ModalDialogProps,
  ModalContentProps,
  ModalHeaderProps,
  ModalIconProps,
  ModalHeadingProps,
  ModalBodyProps,
  ModalFooterProps,
  ModalCloseTriggerProps,
} from "./props.ts";

export { modalVariants } from "../../../styles/src/components/modal/index.ts";

export type { ModalVariants } from "../../../styles/src/components/modal/index.ts";
