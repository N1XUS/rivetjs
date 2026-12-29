// Ported from HeroUI v3.2.6 packages/react/src/components/toast/toast.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { QueuedToast } from "@rivetjs/cdk/state/toast";
import type {
  ToastRegionProps as ToastRegionPrimitiveProps,
  ToastRegionRenderProps,
} from "@rivetjs/cdk/toast";
import type { Ref } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ToastVariants } from "../../../styles/src/components/toast/index.ts";
import {
  DEFAULT_GAP,
  DEFAULT_HOTKEY,
  DEFAULT_MAX_VISIBLE_TOAST,
  DEFAULT_SCALE_FACTOR,
  DEFAULT_TOAST_WIDTH,
} from "./constants.ts";
import type { ToastPlacement } from "./context.ts";
import type { CSSVariables } from "./stack-place.ts";
import type { ToastQueue } from "./toast-queue.ts";
import type { ToastContentValue } from "./types.ts";

/** What a function child of `Toast.Provider` gets for each toast. */
export type ToastRenderFunctionProps<T extends object> = {
  /** The toast to draw, with its content and key. */
  toast: QueuedToast<T>;
  /** Whether the content asks for a spinner. */
  isLoading: boolean;
};

/** Props of the region that ours are more exact about, or that the provider sets itself. */
type OwnedByProvider = "queue" | "children" | "render" | "class" | "style";

/** What an app passes to `Toast.Provider`, which shows the toasts of one queue. */
export interface ToastProviderProps<T extends object = ToastContentValue> extends Omit<
  ToastRegionPrimitiveProps<T>,
  OwnedByProvider
> {
  /** A layout of yours for the toasts, as a function of the toast or as an element. @default title, description and buttons */
  children?: Content | ((renderProps: ToastRenderFunctionProps<T>) => Content);
  /** Added to the classes of the region, or a function of its state. */
  class?: string | ((values: ToastRegionRenderProps<T>) => string);
  /** Added to the style of the region, or a function of its state. */
  style?: CSSVariables | ((values: ToastRegionRenderProps<T>) => CSSVariables);
  /** Gets the element of the region, which is there while there are toasts. */
  ref?: Ref<HTMLElement> | ((el: HTMLElement) => void);
  /**
   * Space between two toasts, in pixels.
   * @default 12
   */
  gap?: number;
  /**
   * Keeps the stack open instead of opening it only under the pointer or with the keyboard. The countdowns go on.
   * @default false
   */
  isExpanded?: boolean;
  /**
   * How many toasts are to be seen at once. The others wait and keep counting down.
   * @default 3
   */
  maxVisibleToasts?: number;
  /**
   * The keys that focus the toasts: names of modifiers in a `KeyboardEvent`, and `event.code` for the others. A modifier that is
   * not in the list has to be up, so Alt+T does not answer to Ctrl+Alt+T. `[]` turns it off.
   * @default ["altKey", "KeyT"]
   */
  hotkey?: string[];
  /**
   * How much smaller each toast behind the front one is.
   * @default 0.05
   */
  scaleFactor?: number;
  /**
   * Where on the screen the toasts stand.
   * @default "bottom"
   */
  placement?: ToastVariants["placement"];
  /** The queue whose toasts are shown here. @default the one of `toast()` */
  queue?: ToastQueue<T>;
  /**
   * Width of the toasts. A number means pixels.
   * @default 460
   */
  width?: number | string;
}

/** The props of the provider as the region needs them, read once and with all defaults filled in. */
export interface RegionOptions extends Required<
  Pick<ToastProviderProps, "gap" | "hotkey" | "isExpanded" | "maxVisibleToasts" | "scaleFactor" | "width">
> {
  /** Added to the classes of the region. */
  class: ToastProviderProps["class"];
  /** Added to the style of the region. */
  style: ToastProviderProps["style"];
  /** Gets the element of the region. */
  ref: ToastProviderProps["ref"];
  /** Where on the screen the toasts stand. */
  placement: ToastPlacement;
}

/** Fills in the defaults. The number of toasts to be seen may also come from the queue. */
export const regionOptionsOf = <T extends object>(props: ToastProviderProps<T>): RegionOptions => ({
  class: props.class as RegionOptions["class"],
  style: props.style as RegionOptions["style"],
  ref: props.ref,
  gap: props.gap ?? DEFAULT_GAP,
  hotkey: props.hotkey ?? DEFAULT_HOTKEY,
  isExpanded: props.isExpanded ?? false,
  maxVisibleToasts: props.maxVisibleToasts ?? props.queue?.maxVisibleToasts ?? DEFAULT_MAX_VISIBLE_TOAST,
  placement: props.placement ?? "bottom",
  scaleFactor: props.scaleFactor ?? DEFAULT_SCALE_FACTOR,
  width: props.width ?? DEFAULT_TOAST_WIDTH,
});
