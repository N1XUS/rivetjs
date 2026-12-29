import { CheckpointAction, CheckpointLater, CheckpointLine, CheckpointText } from "./parts.tsx";
import type { CheckpointActionProps, CheckpointPartProps } from "./parts.tsx";
import { CheckpointRoot } from "./root.tsx";
import type { CheckpointRootProps } from "./root.tsx";

/** A point in a conversation one can go back to. */
export const Checkpoint = Object.assign(CheckpointRoot, {
  Root: CheckpointRoot,
  Line: CheckpointLine,
  Text: CheckpointText,
  Action: CheckpointAction,
  Later: CheckpointLater,
});

/** The props of the parts by name, such as `Checkpoint["ActionProps"]`. */
export type Checkpoint = {
  Props: CheckpointRootProps;
  RootProps: CheckpointRootProps;
  PartProps: CheckpointPartProps;
  ActionProps: CheckpointActionProps;
};

export { checkpointVariants } from "../../../styles/src/components/checkpoint/index.ts";
export type { CheckpointVariants } from "../../../styles/src/components/checkpoint/index.ts";
export { useCheckpoint } from "./context.ts";
export type { CheckpointState } from "./context.ts";
export type { CheckpointLabels } from "./labels.ts";
export { CheckpointAction, CheckpointLater, CheckpointLine, CheckpointText } from "./parts.tsx";
export type { CheckpointActionProps, CheckpointPartProps } from "./parts.tsx";
export { CheckpointRoot } from "./root.tsx";
export type { CheckpointRootProps, CheckpointRootProps as CheckpointProps } from "./root.tsx";
