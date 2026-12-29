import { MorphButtonClose, MorphButtonItem } from "./card.tsx";
import type { MorphButtonCloseProps, MorphButtonItemProps } from "./card.tsx";
import { MorphButtonRoot } from "./root.tsx";
import type { MorphButtonRootProps } from "./root.tsx";

/** A button that becomes its own progress, then a tick, then a card. */
export const MorphButton = Object.assign(MorphButtonRoot, {
  Root: MorphButtonRoot,
  Item: MorphButtonItem,
  Close: MorphButtonClose,
});

/** The props of all parts under one name, for apps that wrap them. */
export type MorphButton = {
  /** Those of the button, for the short way to write it. */
  Props: MorphButtonRootProps;
  /** Those of the button, under the name of its part. */
  RootProps: MorphButtonRootProps;
  /** Those of one line in the card. */
  ItemProps: MorphButtonItemProps;
  /** Those of the button in the card that closes it. */
  CloseProps: MorphButtonCloseProps;
};

export { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
export type { MorphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
export { MorphButtonClose, MorphButtonItem } from "./card.tsx";
export type { MorphButtonCloseProps, MorphButtonItemProps } from "./card.tsx";
export { useMorphButton } from "./context.ts";
export type { MorphButtonState } from "./context.ts";
export type { MorphButtonLabels } from "./labels.ts";
export { MorphButtonRoot } from "./root.tsx";
export type { MorphButtonRootProps, MorphButtonRootProps as MorphButtonProps } from "./root.tsx";
export type { MorphButtonStatus } from "@rivetjs/cdk/morph-button";
