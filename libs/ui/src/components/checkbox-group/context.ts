// A module of its own: `checkbox.tsx` needs it too, and the group imports the checkbox.
import { createContext } from "@rivetjs/reactivity";

import type { CheckboxVariants } from "../../../styles/src/components/checkbox/index.ts";

/** What the group shares with the checkboxes inside. Empty for a checkbox that stands alone. */
interface CheckboxGroupContext {
  /** The colour of the boxes: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: CheckboxVariants["variant"];
}

/** Connects the group with the checkboxes inside. */
const CheckboxGroupContext = createContext<CheckboxGroupContext>({});

export { CheckboxGroupContext };
export type { CheckboxGroupContext as CheckboxGroupContextValue };
