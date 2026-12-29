import { AgentPlanCount, AgentPlanHeader, AgentPlanIndicator, AgentPlanTitle } from "./header.tsx";
import type { AgentPlanHeaderProps } from "./header.tsx";
import { AgentPlanContent, AgentPlanItem, AgentPlanList } from "./list.tsx";
import type { AgentPlanContentProps, AgentPlanItemProps, AgentPlanListProps } from "./list.tsx";
import { AgentPlanProgress } from "./progress.tsx";
import { AgentPlanPreset, AgentPlanRoot } from "./root.tsx";
import type { AgentPlanProps, AgentPlanRootProps } from "./root.tsx";

/** The whole plan from `steps`. `AgentPlan.Root` is the empty one: compose the parts inside it for your own layout. */
export const AgentPlan = Object.assign(AgentPlanPreset, {
  Root: AgentPlanRoot,
  Header: AgentPlanHeader,
  Title: AgentPlanTitle,
  Count: AgentPlanCount,
  Indicator: AgentPlanIndicator,
  Progress: AgentPlanProgress,
  Content: AgentPlanContent,
  List: AgentPlanList,
  Item: AgentPlanItem,
});

/** The props of the parts by name, such as `AgentPlan["ItemProps"]`. */
export type AgentPlan = {
  Props: AgentPlanProps;
  RootProps: AgentPlanRootProps;
  HeaderProps: AgentPlanHeaderProps;
  ContentProps: AgentPlanContentProps;
  ListProps: AgentPlanListProps;
  ItemProps: AgentPlanItemProps;
};

export { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
export type { AgentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
export { useAgentPlan } from "./context.ts";
export * from "./header.tsx";
export type { AgentPlanLabels } from "./labels.ts";
export * from "./list.tsx";
export * from "./progress.tsx";
export * from "./root.tsx";
export { agentPlanStatus } from "./status.ts";
export type { AgentPlanStatus, AgentPlanStep } from "./types.ts";
