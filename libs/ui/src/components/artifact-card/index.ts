import { ArtifactCardActions, ArtifactCardBody, ArtifactCardClose, ArtifactCardOpen } from "./page.tsx";
import { ArtifactCardDescription, ArtifactCardHead, ArtifactCardIcon, ArtifactCardTitle } from "./head.tsx";
import { ArtifactCardFrame, ArtifactCardRoot } from "./root.tsx";
import type { ArtifactCardRootProps } from "./root.tsx";

/** A document in a conversation: a small card that grows into a page and goes back to its place. */
export const ArtifactCard = Object.assign(ArtifactCardRoot, {
  Root: ArtifactCardRoot,
  Frame: ArtifactCardFrame,
  Head: ArtifactCardHead,
  Icon: ArtifactCardIcon,
  Title: ArtifactCardTitle,
  Description: ArtifactCardDescription,
  Open: ArtifactCardOpen,
  Actions: ArtifactCardActions,
  Close: ArtifactCardClose,
  Body: ArtifactCardBody,
});

/** The props of all parts by name, such as `ArtifactCard["RootProps"]`. */
export type ArtifactCard = {
  Props: ArtifactCardRootProps;
  RootProps: ArtifactCardRootProps;
};

export { ArtifactCardActions, ArtifactCardBody, ArtifactCardClose, ArtifactCardOpen } from "./page.tsx";
export { ArtifactCardDescription, ArtifactCardHead, ArtifactCardIcon, ArtifactCardTitle } from "./head.tsx";
export { ArtifactCardFrame, ArtifactCardRoot } from "./root.tsx";
export { useArtifactCard } from "./context.ts";
export type { ArtifactCardLabels, ArtifactCardState } from "./context.ts";
export type { ArtifactCardRootProps, ArtifactCardRootProps as ArtifactCardProps } from "./root.tsx";

export { artifactCardVariants } from "../../../styles/src/components/artifact-card/index.ts";

export type { ArtifactCardVariants } from "../../../styles/src/components/artifact-card/index.ts";
