// Ported from HeroUI v3.2.6 packages/react/src/components/textfield/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TextFieldRoot } from "./textfield.tsx";
import type { TextFieldRootProps } from "./textfield.tsx";

/** A field for text with its label, its help and its message. */
export const TextField = Object.assign(TextFieldRoot, {
  Root: TextFieldRoot,
});

/** The props of the field by name, as `TextField["Props"]`. */
export type TextField = {
  Props: TextFieldRootProps;
  RootProps: TextFieldRootProps;
};

export { TextFieldRoot };

export type { TextFieldRootProps, TextFieldRootProps as TextFieldProps } from "./textfield.tsx";

export { TextFieldContext } from "./textfield-context.ts";

export { textFieldVariants } from "../../../styles/src/components/textfield/index.ts";

export type { TextFieldVariants } from "../../../styles/src/components/textfield/index.ts";
