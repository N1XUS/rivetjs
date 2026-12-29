// Ported from HeroUI v3.2.6 packages/react/src/components/alert-dialog/alert-dialog.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import type { AlertDialogVariants } from "../../../styles/src/components/alert-dialog/index.ts";
import { alertDialogVariants } from "../../../styles/src/components/alert-dialog/index.ts";

/** Where the dialog stands in the window. `auto`: at the bottom on phones, in the middle on wider screens. */
export type AlertDialogPlacement = "auto" | "top" | "center" | "bottom";

/**
 * What root and container share with the parts inside. Empty for parts that stand outside of an
 * `AlertDialog`.
 */
export type AlertDialogContext = {
  /** Set inside of an `AlertDialog`: parts outside of one take only the classes of the app. */
  inAlertDialog?: boolean;
  /** The size of the dialog, from a small one to the whole window. */
  size?: AlertDialogVariants["size"];
  /** Where the dialog stands in the window. */
  placement?: AlertDialogPlacement;
};

/** Connects root and container with the parts inside. */
export const AlertDialogContext = createContext<AlertDialogContext>({});

/** The functions that give the class of each part. */
type AlertDialogSlots = ReturnType<typeof alertDialogVariants>;
const SLOTS = new Map<string, AlertDialogSlots>();
/** The classes of all parts for one look, made once. */
export const variantSlots = (variants: {
  /** The size of the dialog, from a small one to the whole window. */
  size?: AlertDialogVariants["size"];
  /** What the question is about, which colors the icon. */
  status?: AlertDialogVariants["status"];
  /** How the page behind looks: darkened, blurred or as it was. */
  variant?: AlertDialogVariants["variant"];
}): AlertDialogSlots => {
  const key = `${variants.size}|${variants.status}|${variants.variant}`;
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = alertDialogVariants(variants)));
  return slots;
};
/** The classes for a part, `undefined` outside of an `AlertDialog`. */
export const slotsOf = (context: AlertDialogContext): AlertDialogSlots | undefined =>
  context.inAlertDialog ? variantSlots({ size: context.size }) : undefined;
