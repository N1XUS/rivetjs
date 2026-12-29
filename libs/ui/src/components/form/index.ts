// Ported from HeroUI v3.2.6 packages/react/src/components/form/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { FormRoot } from "./form.tsx";
import type { FormRootProps } from "./form.tsx";

/** A form that checks its fields and shows what the server found wrong with them. */
export const Form = Object.assign(FormRoot, {
  Root: FormRoot,
});

/** The props of the form by name, as `Form["Props"]`. */
export type Form = {
  Props: FormRootProps;
  RootProps: FormRootProps;
};

export { FormRoot };

export type { FormRootProps, FormRootProps as FormProps } from "./form.tsx";
