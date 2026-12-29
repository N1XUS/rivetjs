import { SubagentsCount, SubagentsHeader, SubagentsTitle } from "./header.tsx";
import type { SubagentsHeaderProps } from "./header.tsx";
import { SubagentsItem, SubagentsList } from "./list.tsx";
import type { SubagentsItemProps, SubagentsListProps } from "./list.tsx";
import { SubagentsRoot } from "./root.tsx";
import type { SubagentsRootProps } from "./root.tsx";

/** Several helpers at work at the same time, each with its own words. */
export const Subagents = Object.assign(SubagentsRoot, {
  Root: SubagentsRoot,
  Header: SubagentsHeader,
  Title: SubagentsTitle,
  Count: SubagentsCount,
  List: SubagentsList,
  Item: SubagentsItem,
});

/** The props of the parts by name, such as `Subagents["ItemProps"]`. */
export type Subagents = {
  Props: SubagentsRootProps;
  RootProps: SubagentsRootProps;
  HeaderProps: SubagentsHeaderProps;
  ListProps: SubagentsListProps;
  ItemProps: SubagentsItemProps;
};

export { subagentsVariants } from "../../../styles/src/components/subagents/index.ts";
export type { SubagentsVariants } from "../../../styles/src/components/subagents/index.ts";
export { useSubagents } from "./context.ts";
export type { SubagentsState } from "./context.ts";
export { SubagentsCount, SubagentsHeader, SubagentsTitle } from "./header.tsx";
export type { SubagentsHeaderProps } from "./header.tsx";
export type { SubagentsLabels } from "./labels.ts";
export { SubagentsItem, SubagentsList } from "./list.tsx";
export type { SubagentsItemProps, SubagentsItemState, SubagentsListProps } from "./list.tsx";
export { SubagentsRoot } from "./root.tsx";
export type { SubagentsRootProps, SubagentsRootProps as SubagentsProps } from "./root.tsx";
export { subagentsStatus } from "./status.ts";
export type { Subagent, SubagentStatus } from "./status.ts";
