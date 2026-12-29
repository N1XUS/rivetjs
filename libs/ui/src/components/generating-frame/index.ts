import { GeneratingFrameRoot } from "./generating-frame.tsx";
import type { GeneratingFrameRootProps } from "./generating-frame.tsx";

/** A box for a picture, a video or a chart that is still being made. */
export const GeneratingFrame = Object.assign(GeneratingFrameRoot, {
  Root: GeneratingFrameRoot,
});

/** The props by name, such as `GeneratingFrame["RootProps"]`. */
export type GeneratingFrame = {
  Props: GeneratingFrameRootProps;
  RootProps: GeneratingFrameRootProps;
};

export { GeneratingFrameRoot };
export type {
  GeneratingFrameChipState,
  GeneratingFrameRootProps,
  GeneratingFrameRootProps as GeneratingFrameProps,
} from "./generating-frame.tsx";

export { generatingFrameVariants } from "../../../styles/src/components/generating-frame/index.ts";

export type { GeneratingFrameVariants } from "../../../styles/src/components/generating-frame/index.ts";
