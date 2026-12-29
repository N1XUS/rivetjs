import { ChatToolApproval } from "./approval.tsx";
import type { ChatToolApprovalProps } from "./approval.tsx";
import { ChatToolArgs, ChatToolContent, ChatToolError, ChatToolFacts, ChatToolResult } from "./content.tsx";
import type {
  ChatToolArgsProps,
  ChatToolContentProps,
  ChatToolErrorProps,
  ChatToolFactsProps,
  ChatToolResultProps,
} from "./content.tsx";
import { ChatToolGroupContent, ChatToolGroupRoot, ChatToolGroupTrigger } from "./group.tsx";
import type { ChatToolGroupRootProps } from "./group.tsx";
import { ChatToolRoot } from "./root.tsx";
import type { ChatToolRootProps } from "./root.tsx";
import { ChatToolIcon, ChatToolStatusIcon, ChatToolTitle, ChatToolTrigger } from "./trigger.tsx";
import type { ChatToolStatusIconProps, ChatToolTitleProps, ChatToolTriggerProps } from "./trigger.tsx";

/** One call of a tool in an answer, which can ask before it runs. */
export const ChatTool = Object.assign(ChatToolRoot, {
  Root: ChatToolRoot,
  Trigger: ChatToolTrigger,
  Title: ChatToolTitle,
  StatusIcon: ChatToolStatusIcon,
  Icon: ChatToolIcon,
  Content: ChatToolContent,
  Facts: ChatToolFacts,
  Args: ChatToolArgs,
  Result: ChatToolResult,
  Error: ChatToolError,
  Approval: ChatToolApproval,
});

/** The props of all parts by name, such as `ChatTool["RootProps"]`. */
export type ChatTool = {
  Props: ChatToolRootProps;
  RootProps: ChatToolRootProps;
  TriggerProps: ChatToolTriggerProps;
  TitleProps: ChatToolTitleProps;
  StatusIconProps: ChatToolStatusIconProps;
  ContentProps: ChatToolContentProps;
  FactsProps: ChatToolFactsProps;
  ArgsProps: ChatToolArgsProps;
  ResultProps: ChatToolResultProps;
  ErrorProps: ChatToolErrorProps;
  ApprovalProps: ChatToolApprovalProps;
};

/** Several tool calls folded behind one line. */
export const ChatToolGroup = Object.assign(ChatToolGroupRoot, {
  Root: ChatToolGroupRoot,
  Trigger: ChatToolGroupTrigger,
  Content: ChatToolGroupContent,
});

/** The props of the parts of a group by name. */
export type ChatToolGroup = {
  Props: ChatToolGroupRootProps;
  RootProps: ChatToolGroupRootProps;
  TriggerProps: ChatToolTriggerProps;
  ContentProps: ChatToolContentProps;
};

export { chatToolVariants } from "../../../styles/src/components/chat-tool/index.ts";
export type { ChatToolVariants } from "../../../styles/src/components/chat-tool/index.ts";
export * from "./approval.tsx";
export * from "./content.tsx";
export type { ChatToolState } from "./context.ts";
export * from "./group.tsx";
export type { ChatToolGroupRootProps as ChatToolGroupProps } from "./group.tsx";
export type { ChatToolLabels } from "./labels.ts";
export * from "./root.tsx";
export type { ChatToolRootProps as ChatToolProps } from "./root.tsx";
export * from "./trigger.tsx";
export type { ChatToolIconProps } from "./trigger.tsx";
