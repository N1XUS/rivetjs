import { VeilRoot } from "./veil.tsx";
import type { VeilRootProps } from "./veil.tsx";

/** A slow field of your own colours behind the content of a box, for a hero or a card. */
export const Veil = Object.assign(VeilRoot, {
  Root: VeilRoot,
});

/** The props of the component by name, such as `Veil["RootProps"]`. */
export type Veil = {
  Props: VeilRootProps;
  RootProps: VeilRootProps;
};

export { VeilRoot } from "./veil.tsx";
export type { VeilRootProps, VeilRootProps as VeilProps } from "./veil.tsx";

export { veilVariants } from "../../../styles/src/components/veil/index.ts";

export type { VeilVariants } from "../../../styles/src/components/veil/index.ts";
