// Ported from HeroUI v3.2.6 packages/react/src/components/combo-box/combo-box.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
// A module of its own: `Input` reads the variant from here and must not load the ComboBox with it.
import { createContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { ChosenOnly, TagMarks } from "../../utils/selected-tags/index.ts";
import type { ComboBoxVariants } from "../../../styles/src/components/combo-box/index.ts";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `ComboBox`. */
type ComboBoxContext = {
  /** Set inside of a `ComboBox`: parts outside of one take only the classes of the app. */
  inComboBox?: boolean;
  /** The field takes the whole width of its parent. */
  fullWidth?: ComboBoxVariants["fullWidth"];
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: "primary" | "secondary";
  /** What the keys work on besides the words, in a field that keeps several options. */
  marks?: TagMarks;
  /** Holds what the list is narrowed to, in a field that keeps several options. */
  only?: Signal<ChosenOnly | null>;
};

/** Connects the root with the parts inside, and with a ui `Input` in it. */
const ComboBoxContext = createContext<ComboBoxContext>({});

export { ComboBoxContext };
export type { ComboBoxContext as ComboBoxContextValue };
