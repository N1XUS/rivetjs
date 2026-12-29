import { createContext } from "@rivetjs/reactivity";

import { accordionVariants } from "../../../styles/src/components/accordion/index.ts";
import type { AccordionVariants } from "../../../styles/src/components/accordion/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";

/** The look of an accordion. `__none` stands for a root without a `variant`. */
export type AccordionVariant = NonNullable<AccordionVariants["variant"]> | "__none";

/** What the root shares with its parts. Empty for parts that stand outside of an `Accordion`. */
export interface AccordionContextValue {
  /** The look of the root, `undefined` outside of one: parts take only the classes of the app there. */
  variant?: AccordionVariant;
  /** Whether the lines between the items are left out. */
  hideSeparator?: boolean;
  /** Set for an accordion of plain `<details>`, where the browser knows which items are open. */
  native?: NativeAccordion;
}

/** An accordion without any script. */
export interface NativeAccordion {
  /** The name that all items share, so that the browser closes one when another opens. Missing when several may be open. */
  name?: string;
  /** Whether no item can be opened. */
  isDisabled: boolean;
}

/** What an item without script shares with its heading, trigger and panel. */
export interface NativeItem {
  /** The start of the ids by which the trigger names the panel. */
  id: string;
  /** Whether this item cannot be opened. */
  isDisabled: boolean;
}

/** Connects the root with its parts. */
export const AccordionContext = createContext<AccordionContextValue>({});

/** Connects an item without script with its parts. */
export const NativeItemContext = createContext<NativeItem | null>(null);

/** The functions that give the class of each part. */
type AccordionSlots = ReturnType<typeof accordionVariants>;

const SLOTS: Partial<Record<AccordionVariant, AccordionSlots>> = {};

/** The classes for a variant, worked out once. */
export const slotsFor = (variant: AccordionVariant): AccordionSlots =>
  (SLOTS[variant] ??= accordionVariants({ variant: variant === "__none" ? undefined : variant }));

/** The classes for a part, `undefined` outside of an `Accordion`. */
export const slotsOf = (context: AccordionContextValue): AccordionSlots | undefined =>
  context.variant === undefined ? undefined : slotsFor(context.variant);

/** The surface that things inside stand on: a surface of its own for `surface`, otherwise the one around the accordion. */
export const surfaceOf = (
  variant: AccordionVariant,
  outer: SurfaceVariants["variant"],
): SurfaceVariants["variant"] => (variant === "surface" ? "default" : outer);
