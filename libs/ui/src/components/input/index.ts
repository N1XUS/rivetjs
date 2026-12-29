// Ported from HeroUI v3.2.6 packages/react/src/components/input/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { InputRoot } from "./input.tsx";
import type { InputRootProps } from "./input.tsx";

/** A field for one line of text, alone or inside of a `TextField`. */
export const Input = Object.assign(InputRoot, {
  Root: InputRoot,
});

/** The props of the input by name, as `Input["Props"]`. */
export type Input = {
  Props: InputRootProps;
  RootProps: InputRootProps;
};

export { InputRoot };

export type { InputRootProps, InputRootProps as InputProps } from "./input.tsx";

export { inputVariants } from "../../../styles/src/components/input/index.ts";

export type { InputVariants } from "../../../styles/src/components/input/index.ts";
