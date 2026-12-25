// AgentPlan: the steps an agent works through.
import { AgentPlanContent, AgentPlanHeader, AgentPlanItem, AgentPlanList, AgentPlanProgress, AgentPlanRoot } from "./agent-plan.tsx";
import type { AgentPlanContentProps, AgentPlanHeaderProps, AgentPlanItemProps, AgentPlanListProps, AgentPlanRootProps } from "./agent-plan.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const AgentPlan = Object.assign(AgentPlanRoot, {
  Root: AgentPlanRoot,
  Header: AgentPlanHeader,
  Progress: AgentPlanProgress,
  Content: AgentPlanContent,
  List: AgentPlanList,
  Item: AgentPlanItem,
});

export type AgentPlan = {
  Props: AgentPlanRootProps;
  RootProps: AgentPlanRootProps;
  HeaderProps: AgentPlanHeaderProps;
  ContentProps: AgentPlanContentProps;
  ListProps: AgentPlanListProps;
  ItemProps: AgentPlanItemProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Components
 * -----------------------------------------------------------------------------------------------*/
export { AgentPlanRoot, AgentPlanHeader, AgentPlanProgress, AgentPlanContent, AgentPlanList, AgentPlanItem, agentPlanStatus } from "./agent-plan.tsx";
export type {
  AgentPlanStatus,
  AgentPlanStep,
  AgentPlanLabels,
  AgentPlanRootProps,
  AgentPlanRootProps as AgentPlanProps,
  AgentPlanHeaderProps,
  AgentPlanContentProps,
  AgentPlanListProps,
  AgentPlanItemProps,
} from "./agent-plan.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { agentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";

export type { AgentPlanVariants } from "../../../styles/src/components/agent-plan/index.ts";
