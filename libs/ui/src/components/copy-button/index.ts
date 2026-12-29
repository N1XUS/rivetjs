import { CopyButtonRoot } from "./copy-button.tsx";
import type { CopyButtonRootProps } from "./copy-button.tsx";

/** A button that copies a text and shows how it went. */
export const CopyButton = Object.assign(CopyButtonRoot, {
  Root: CopyButtonRoot,
});

/** The props by name, such as `CopyButton["RootProps"]`. */
export type CopyButton = {
  Props: CopyButtonRootProps;
  RootProps: CopyButtonRootProps;
};

export { CopyButtonRoot };
export type {
  CopyButtonLabels,
  CopyButtonRootProps,
  CopyButtonRootProps as CopyButtonProps,
} from "./copy-button.tsx";

export { copyButtonVariants } from "../../../styles/src/components/copy-button/index.ts";

export type { CopyButtonVariants } from "../../../styles/src/components/copy-button/index.ts";
