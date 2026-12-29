// Ported from HeroUI v3.2.6 packages/react/src/components/field-error/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { FieldErrorRoot } from "./field-error.tsx";
import type { FieldErrorRootProps } from "./field-error.tsx";

/** What is wrong with a field, under it, for as long as it is wrong. */
export const FieldError = Object.assign(FieldErrorRoot, {
  Root: FieldErrorRoot,
});

/** The props of the message by name, as `FieldError["Props"]`. */
export type FieldError = {
  Props: FieldErrorRootProps;
  RootProps: FieldErrorRootProps;
};

export { FieldErrorRoot };

export type { FieldErrorRootProps, FieldErrorRootProps as FieldErrorProps } from "./field-error.tsx";

export { fieldErrorVariants } from "../../../styles/src/components/field-error/index.ts";

export type { FieldErrorVariants } from "../../../styles/src/components/field-error/index.ts";
