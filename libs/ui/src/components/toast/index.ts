// Ported from HeroUI v3.2.6 packages/react/src/components/toast/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ToastIndicator } from "./indicator.tsx";
import type { ToastIndicatorProps } from "./indicator.tsx";
import { ToastActionButton, ToastCloseButton, ToastContent, ToastDescription, ToastTitle } from "./parts.tsx";
import type {
  ToastActionButtonProps,
  ToastCloseButtonProps,
  ToastContentProps,
  ToastDescriptionProps,
  ToastTitleProps,
} from "./parts.tsx";
import type { ToastProviderProps } from "./provider-props.ts";
import { ToastProvider } from "./provider.tsx";
import { toast, toastQueue } from "./toast-function.ts";
import { ToastQueue } from "./toast-queue.ts";
import { Toast as ToastRoot } from "./toast.tsx";
import type { ToastProps } from "./toast.tsx";

/** A short message that comes in at the edge of the screen and goes by itself. */
export const Toast = Object.assign(ToastRoot, {
  Provider: ToastProvider,
  Content: ToastContent,
  Indicator: ToastIndicator,
  Title: ToastTitle,
  Description: ToastDescription,
  ActionButton: ToastActionButton,
  CloseButton: ToastCloseButton,
  Queue: ToastQueue,
  toast,
});

/** The props of all parts by name, such as `Toast["ProviderProps"]`. */
export type Toast = {
  Props: ToastProps;
  ProviderProps: ToastProviderProps;
  ContentProps: ToastContentProps;
  IndicatorProps: ToastIndicatorProps;
  TitleProps: ToastTitleProps;
  DescriptionProps: ToastDescriptionProps;
  ActionProps: ToastActionButtonProps;
  CloseButtonProps: ToastCloseButtonProps;
};

export { toastVariants } from "../../../styles/src/components/toast/index.ts";
export type { ToastVariants } from "../../../styles/src/components/toast/index.ts";
export {
  DEFAULT_EXIT_DURATION,
  DEFAULT_GAP,
  DEFAULT_HOTKEY,
  DEFAULT_MAX_VISIBLE_TOAST,
  DEFAULT_TOAST_TIMEOUT,
} from "./constants.ts";
export { ToastActionButton, ToastCloseButton, ToastContent, ToastDescription, ToastTitle } from "./parts.tsx";
export { ToastIndicator, ToastProvider, ToastQueue, toast, toastQueue };
export type {
  ToastActionButtonProps,
  ToastCloseButtonProps,
  ToastContentProps,
  ToastDescriptionProps,
  ToastIndicatorProps,
  ToastProps,
  ToastProviderProps,
  ToastTitleProps,
};
export type { ToastContentValue, ToastOptions, ToastPromiseOptions, ToastQueueOptions } from "./types.ts";
