// Ported from HeroUI v3.2.6 packages/react/src/components/autocomplete/autocomplete.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { SelectState } from "@rivetjs/cdk/select/parts";
import { selectedKeys } from "@rivetjs/cdk/select/parts";
import { createContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { ChosenOnly, TagMarks } from "../../utils/selected-tags/index.ts";
import type { Ref } from "@rivetjs/runtime/jsx-runtime";

import type { AutocompleteVariants } from "../../../styles/src/components/autocomplete/index.ts";
import { autocompleteVariants } from "../../../styles/src/components/autocomplete/index.ts";

/** What the root shares with the parts inside. Empty for parts that stand outside of an `Autocomplete`. */
export type AutocompleteContext = {
  /** Set inside of an `Autocomplete`: parts outside of one take only the classes of the app. */
  inAutocomplete?: boolean;
  /** The field takes the whole width of its parent. */
  fullWidth?: AutocompleteVariants["fullWidth"];
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: AutocompleteVariants["variant"];
  /** Called after the choice was cleared with the clear button. */
  onClear?: (() => void) | undefined;
  /** The element of the trigger, under which the panel opens. */
  triggerRef?: Ref<HTMLDivElement>;
  /** The field cannot be opened or cleared. */
  isDisabled?: boolean | undefined;
  /** Holds what the list is narrowed to, in a field that keeps several options. */
  only?: Signal<ChosenOnly | null> | undefined;
  /** What the keys of the trigger work on, in a field that keeps several options. */
  marks?: TagMarks | undefined;
};

/** Connects the root with the trigger, the value and the panel inside. */
export const AutocompleteContext = createContext<AutocompleteContext>({});

/** The functions that give the class of each part. */
type AutocompleteSlots = ReturnType<typeof autocompleteVariants>;
/** The classes of all parts for one look, made once. */
const SLOTS = new Map<string, AutocompleteSlots>();
/** Gives a part its classes, or `undefined` when it stands outside of an `Autocomplete`. */
export const slotsOf = (context: AutocompleteContext): AutocompleteSlots | undefined => {
  if (!context.inAutocomplete) return undefined;
  const { fullWidth, variant } = context;
  const key = `${fullWidth}|${variant}`;
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = autocompleteVariants({ fullWidth, variant })));
  return slots;
};

/** Whether nothing is chosen, so there is nothing to clear. */
export const isSelectionEmpty = (state: SelectState<any> | null): boolean =>
  state ? selectedKeys(state).length === 0 : true;
