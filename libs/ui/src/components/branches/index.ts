import { BranchesActions, BranchesBranchHere, BranchesCopyId } from "./actions.tsx";
import type { BranchesActionsProps } from "./actions.tsx";
import { BranchesCommitRow, BranchesDescription, BranchesText, BranchesTitle } from "./commit.tsx";
import type { BranchesCommitProps, BranchesTextProps } from "./commit.tsx";
import {
  BranchesButtons,
  BranchesFooter,
  BranchesMainButton,
  BranchesSideButton,
  BranchesStatus,
} from "./footer.tsx";
import type { BranchesButtonProps, BranchesFooterProps } from "./footer.tsx";
import { BranchesGraph } from "./graph.tsx";
import type { BranchesGraphProps } from "./graph.tsx";
import {
  BranchesCurrent,
  BranchesHeader,
  BranchesIcon,
  BranchesRepository,
  BranchesUndo,
} from "./header.tsx";
import type { BranchesHeaderProps } from "./header.tsx";
import { BranchesFold, BranchesName, BranchesNames } from "./names.tsx";
import type { BranchesFoldProps, BranchesNameProps, BranchesNamesProps } from "./names.tsx";
import { BranchesRoot } from "./root.tsx";
import type { BranchesRootProps } from "./root.tsx";

/** The history of a repository, with branches to switch, merge and put away. */
export const Branches = Object.assign(BranchesRoot, {
  Root: BranchesRoot,
  Header: BranchesHeader,
  Icon: BranchesIcon,
  Repository: BranchesRepository,
  Current: BranchesCurrent,
  Undo: BranchesUndo,
  Graph: BranchesGraph,
  Commit: BranchesCommitRow,
  Text: BranchesText,
  Title: BranchesTitle,
  Description: BranchesDescription,
  Names: BranchesNames,
  Name: BranchesName,
  Fold: BranchesFold,
  Actions: BranchesActions,
  BranchHere: BranchesBranchHere,
  CopyId: BranchesCopyId,
  Footer: BranchesFooter,
  Status: BranchesStatus,
  Buttons: BranchesButtons,
  SideButton: BranchesSideButton,
  MainButton: BranchesMainButton,
});

/** The props of the parts by name, such as `Branches["NameProps"]`. */
export type Branches = {
  Props: BranchesRootProps;
  RootProps: BranchesRootProps;
  ActionsProps: BranchesActionsProps;
  ButtonProps: BranchesButtonProps;
  CommitProps: BranchesCommitProps;
  FoldProps: BranchesFoldProps;
  FooterProps: BranchesFooterProps;
  GraphProps: BranchesGraphProps;
  HeaderProps: BranchesHeaderProps;
  NameProps: BranchesNameProps;
  NamesProps: BranchesNamesProps;
  TextProps: BranchesTextProps;
};

export { branchesVariants } from "../../../styles/src/components/branches/index.ts";
export type { BranchesVariants } from "../../../styles/src/components/branches/index.ts";
export type { BranchesBranch, BranchesCommit, BranchesLine } from "@rivetjs/cdk/branches";
export * from "./actions.tsx";
export * from "./commit.tsx";
export { useBranches, useBranchesCommit } from "./context.ts";
export * from "./footer.tsx";
export * from "./graph.tsx";
export * from "./header.tsx";
export type { BranchesLabels } from "./labels.ts";
export * from "./names.tsx";
export { BranchesRoot } from "./root.tsx";
export type { BranchesRootProps, BranchesRootProps as BranchesProps } from "./root.tsx";
export type { BranchesCommitState, BranchesEnd, BranchesNameState, BranchesState } from "./types.ts";
