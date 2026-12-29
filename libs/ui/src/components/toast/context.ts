import { createContext } from "@rivetjs/reactivity";

import { toastVariants } from "../../../styles/src/components/toast/index.ts";
import type { ToastVariants } from "../../../styles/src/components/toast/index.ts";

/** Where on the screen the toasts stand. */
export type ToastPlacement = NonNullable<ToastVariants["placement"]>;

/** What a region shares with its toasts. Empty for parts that stand outside of a `Toast.Provider`. */
export interface ToastContextValue {
  /** Set inside a region: the parts take our classes there. */
  isInRegion?: boolean;
  /** Where on the screen the toasts stand. */
  placement?: ToastVariants["placement"];
  /** How much smaller each toast behind the front one is. */
  scaleFactor?: number;
  /** Space between two toasts, in pixels. */
  gap?: number;
  /** How many toasts are to be seen at once. */
  maxVisibleToasts?: number;
  /** The measured height of each toast by its key, in pixels. */
  heightsByKey?: () => Record<string, number>;
  /** The keys of the toasts that play their exit animation. */
  exitingKeys?: () => ReadonlySet<string>;
  /** Removes a closing toast when the exit animations of its element end. Missing when the queue knows no exits. */
  exitWithElement?: (key: string, element: HTMLElement) => void;
  /** Whether the stack is open, with all toasts side by side. */
  isExpanded?: () => boolean;
  /** Whether the window is as narrow as a phone. */
  isMobile?: () => boolean;
  /** Stores the height of a toast, for its neighbours to make room. */
  onToastHeightChange?: (key: string, height: number) => void;
  /** Forgets the height of a toast that is gone. */
  onToastHeightRemove?: (key: string) => void;
}

/** Connects the region with the parts of its toasts. */
export const ToastContext = createContext<ToastContextValue>({});

/** The functions that give the class of each part. */
type ToastSlots = ReturnType<typeof toastVariants>;

const SLOTS = new Map<string, ToastSlots>();

/** The classes for a placement, worked out once. */
export const slotsFor = (placement: ToastVariants["placement"]): ToastSlots => {
  const key = String(placement);
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = toastVariants({ placement })));
  return slots;
};

/** The classes for a part, `undefined` outside of a region: there it has only those of the app. */
export const slotsOf = (context: ToastContextValue): ToastSlots | undefined =>
  context.isInRegion ? slotsFor(context.placement) : undefined;
