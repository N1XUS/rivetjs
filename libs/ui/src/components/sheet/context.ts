import { createContext } from "@rivetjs/reactivity";

import { sheetVariants } from "../../../styles/src/components/sheet/index.ts";
import type { SheetVariants } from "../../../styles/src/components/sheet/index.ts";
import type { SheetState } from "./sheet-state.ts";

/** What the root shares with its parts. Empty for parts that stand outside of a `Sheet`. */
export interface SheetContextValue {
  /** Options and snap point. Without them parts take only the classes of the app. */
  state?: SheetState;
}

/** Connects the root with its parts. */
export const SheetContext = createContext<SheetContextValue>({});

/** The functions that give the class of each part. */
type SheetSlots = ReturnType<typeof sheetVariants>;

/** The choices that change a class. */
type SheetLook = Pick<SheetVariants, "placement" | "isDetached" | "variant">;

const SLOTS = new Map<string, SheetSlots>();

/** The classes for a look, worked out once. */
export const slotsFor = (look: SheetLook): SheetSlots => {
  const key = `${look.placement}|${look.isDetached}|${look.variant}`;
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = sheetVariants(look)));
  return slots;
};

/** The classes for a part, `undefined` outside of a `Sheet`. */
export const slotsOf = ({ state }: SheetContextValue): SheetSlots | undefined =>
  state && slotsFor({ placement: state.placement, isDetached: state.isDetached });
