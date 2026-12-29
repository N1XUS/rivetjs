import { createContext } from "@rivetjs/reactivity";

import type { NumberStepperVariants } from "../../../styles/src/components/number-stepper/index.ts";
import { numberStepperVariants } from "../../../styles/src/components/number-stepper/index.ts";

/** What the root shares with its parts. Empty for parts that stand outside of a `NumberStepper`. */
export interface NumberStepperContextValue {
  /** The size of the pill, the buttons and the number: `sm`, `md` or `lg`. */
  size?: NumberStepperVariants["size"];
  /** Whether a new value moves into its place. */
  isAnimated?: boolean;
  /** Whether only the plus button is left at the lowest value. */
  isCollapsible?: boolean;
}

/** Connects the root with its parts. */
export const NumberStepperContext = createContext<NumberStepperContextValue>({});

/** The functions that give the class of each part. */
type NumberStepperSlots = ReturnType<typeof numberStepperVariants>;

/** The classes of all parts by size, each made once. */
const SLOTS: Record<string, NumberStepperSlots> = {};

/** The classes for a size, worked out once. */
export const slotsFor = (size: NumberStepperVariants["size"]): NumberStepperSlots =>
  (SLOTS[String(size)] ??= numberStepperVariants({ size }));

/** The classes for the parts of this stepper. */
export const slotsOf = (context: NumberStepperContextValue): NumberStepperSlots => slotsFor(context.size);
