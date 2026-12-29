// Ported from HeroUI v3.2.6 packages/react/src/components/textfield/textfield.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
// A module of its own: `Input` and `TextArea` read it and must not load the whole field with it.
import { createContext } from "@rivetjs/reactivity";

/** What the field shares with the inputs inside. Empty for an input that stands alone. */
type TextFieldContext = {
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: "primary" | "secondary";
};

/** Connects the field with the `Input`, `TextArea` or `InputGroup` inside. */
const TextFieldContext = createContext<TextFieldContext>({});

export { TextFieldContext };
export type { TextFieldContext as TextFieldContextValue };
