import { HoldButtonRoot } from "./hold-button.tsx";
import type { HoldButtonRootProps } from "./hold-button.tsx";

/** A button that has to be held, for things that cannot be taken back. */
export const HoldButton = Object.assign(HoldButtonRoot, {
  Root: HoldButtonRoot,
});

/** The props of the component by name, such as `HoldButton["RootProps"]`. */
export type HoldButton = {
  Props: HoldButtonRootProps;
  RootProps: HoldButtonRootProps;
};

export type { HoldButtonState } from "@rivetjs/cdk/hold-button";
export { holdButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
export type { HoldButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
export { HoldButtonRoot } from "./hold-button.tsx";
export type { HoldButtonRootProps, HoldButtonRootProps as HoldButtonProps } from "./hold-button.tsx";
export type { HoldButtonLabels } from "./labels.ts";
