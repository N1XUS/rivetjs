import { comboBoxVariants } from "../../../styles/src/components/combo-box/index.ts";
import type { ComboBoxContextValue } from "./combo-box-context.ts";

/** The functions that give the class of each part. */
type ComboBoxSlots = ReturnType<typeof comboBoxVariants>;
/** The classes of all parts for one look, made once. */
const SLOTS = new Map<string, ComboBoxSlots>();
/** Gives a part its classes, or `undefined` when it stands outside of a `ComboBox`. */
export const slotsOf = (context: ComboBoxContextValue): ComboBoxSlots | undefined => {
  if (!context.inComboBox) return undefined;
  const fullWidth = context.fullWidth;
  const key = `${fullWidth}`;
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = comboBoxVariants({ fullWidth })));
  return slots;
};
