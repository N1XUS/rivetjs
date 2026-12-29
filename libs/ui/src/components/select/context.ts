// Ported from HeroUI v3.2.6 packages/react/src/components/select/select.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { ChosenOnly, TagMarks } from "../../utils/selected-tags/index.ts";

import type { SelectVariants } from "../../../styles/src/components/select/index.ts";
import { selectVariants } from "../../../styles/src/components/select/index.ts";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `Select`. */
export type SelectContext = {
  /** Set inside of a `Select`: parts outside of one take only the classes of the app. */
  inSelect?: boolean;
  /** The field takes the whole width of its parent. */
  fullWidth?: SelectVariants["fullWidth"];
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: SelectVariants["variant"];
  /** Called after the choice was cleared, by the clear button or by its key. */
  onClear?: (() => void) | undefined;
  /** The field cannot be opened or cleared. */
  isDisabled?: boolean | undefined;
  /** Holds what the list is narrowed to, in a field that keeps several options. */
  only?: Signal<ChosenOnly | null> | undefined;
  /** What the keys of the trigger work on, in a field that keeps several options. */
  marks?: TagMarks | undefined;
};

/** Connects the root with the trigger, the value and the panel inside. */
export const SelectContext = createContext<SelectContext>({});

/** The functions that give the class of each part. */
type SelectSlots = ReturnType<typeof selectVariants>;
/** The classes of all parts for one look, made once. */
const SLOTS = new Map<string, SelectSlots>();
/** Gives a part its classes, or `undefined` when it stands outside of a `Select`. */
export const slotsOf = (context: SelectContext): SelectSlots | undefined => {
  if (!context.inSelect) return undefined;
  const fullWidth = context.fullWidth,
    variant = context.variant;
  const key = `${fullWidth}|${variant}`;
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = selectVariants({ fullWidth, variant })));
  return slots;
};
