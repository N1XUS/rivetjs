// Ported from HeroUI v3.2.6 packages/react/src/components/textarea/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TextAreaRoot } from "./textarea.tsx";
import type { TextAreaRootProps } from "./textarea.tsx";

/** A field for several lines of text, alone or inside of a `TextField`. */
export const TextArea = Object.assign(TextAreaRoot, {
  Root: TextAreaRoot,
});

/** The props of the text area by name, as `TextArea["Props"]`. */
export type TextArea = {
  Props: TextAreaRootProps;
  RootProps: TextAreaRootProps;
};

export { TextAreaRoot };

export type { TextAreaRootProps, TextAreaRootProps as TextAreaProps } from "./textarea.tsx";

export { textAreaVariants } from "../../../styles/src/components/textarea/index.ts";

export type { TextAreaVariants } from "../../../styles/src/components/textarea/index.ts";
