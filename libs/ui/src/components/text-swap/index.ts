import { TextSwapRoot } from "./text-swap.tsx";
import type { TextSwapRootProps } from "./text-swap.tsx";

/** A short text that changes with a transition. */
export const TextSwap = Object.assign(TextSwapRoot, {
  Root: TextSwapRoot,
});

/** The props by name, such as `TextSwap["RootProps"]`. */
export type TextSwap = {
  Props: TextSwapRootProps;
  RootProps: TextSwapRootProps;
};

export { TextSwapRoot } from "./text-swap.tsx";
export type { TextSwapRootProps, TextSwapRootProps as TextSwapProps } from "./text-swap.tsx";

export { textSwapVariants } from "../../../styles/src/components/text-swap/index.ts";

export type { TextSwapVariants } from "../../../styles/src/components/text-swap/index.ts";
