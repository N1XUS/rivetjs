// Ported from packages/react-aria-components/src/Dialog.tsx (`DialogContext`), Apache-2.0, © Adobe.
// Rivet: its own tiny module so Modal / Popover / Sheet can provide it without importing the Dialog
// component (`aria-labelledby` may be an accessor). `OverlayTriggerStateContext` lives in `../overlay/contexts.ts`.
import { createContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import type { OverlayTriggerState } from "../state/overlays.ts";
import type { ContextValue } from "../slots/index.tsx";
import type { DialogFold } from "../modal/motion.ts";
import type { DialogProps } from "./index.tsx";

export type { DialogProps };

/** What a parent passes to its `<Dialog>`: Dialog props, `aria-labelledby` as a value or an accessor. */
export interface DialogContextValue extends Omit<DialogProps, "aria-labelledby"> {
  "aria-labelledby"?: string | (() => string | undefined);
  /** @private DialogTrigger's overlay id (RA mergeIds target): a Dialog with its own `id` sets it, so `aria-controls` follows. */
  idRef?: Signal<string>;
}

/** Props for the nearest `<Dialog>` from a parent (RAC `DialogContext`). */
export const DialogContext = createContext<ContextValue<DialogContextValue, HTMLElement>>(null);

export interface DialogCloseOptions {
  /**
   * What the dialog has changed: with a `motion` it closes into this element instead of going back to what opened it. An element that is
   * new (a row that was added) fades in while the dialog closes onto it. A function is asked after the page has changed.
   */
  into?: Element | null | (() => Element | null | undefined);
  /** The element goes away together with the dialog (a row that was deleted): the dialog closes into the line where it was. */
  isRemoved?: boolean;
}

/** `close({ into })`: what the modal of a state closes into. Taken by the modal when it closes. */
export const dialogFolds = new WeakMap<OverlayTriggerState, DialogFold>();
