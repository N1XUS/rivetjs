import { ChatSourcesFavicons, ChatSourcesList } from "./list.tsx";
import type { ChatSourcesFaviconsProps, ChatSourcesListProps } from "./list.tsx";
import { ChatSourceIcon, ChatSourcePreview, ChatSourceTitle, ChatSourceTrigger } from "./pill.tsx";
import type {
  ChatSourceIconProps,
  ChatSourcePreviewProps,
  ChatSourceTitleProps,
  ChatSourceTriggerProps,
} from "./pill.tsx";
import { ChatSourceRoot } from "./source.tsx";
import type { ChatSourceRootProps } from "./source.tsx";
import { ChatSourcesContent, ChatSourcesRoot, ChatSourcesTrigger } from "./sources.tsx";
import type { ChatSourcesContentProps, ChatSourcesRootProps, ChatSourcesTriggerProps } from "./sources.tsx";

/** A pill for one source of an answer, with a small card about it. */
export const ChatSource = Object.assign(ChatSourceRoot, {
  Root: ChatSourceRoot,
  Trigger: ChatSourceTrigger,
  Icon: ChatSourceIcon,
  Title: ChatSourceTitle,
  Preview: ChatSourcePreview,
});

/** The props of the parts of one source by name. */
export type ChatSource = {
  Props: ChatSourceRootProps;
  RootProps: ChatSourceRootProps;
  TriggerProps: ChatSourceTriggerProps;
  IconProps: ChatSourceIconProps;
  TitleProps: ChatSourceTitleProps;
  PreviewProps: ChatSourcePreviewProps;
};

/** All sources of an answer behind one line. */
export const ChatSources = Object.assign(ChatSourcesRoot, {
  Root: ChatSourcesRoot,
  Trigger: ChatSourcesTrigger,
  Content: ChatSourcesContent,
  List: ChatSourcesList,
  Favicons: ChatSourcesFavicons,
});

/** The props of the parts of a list of sources by name. */
export type ChatSources = {
  Props: ChatSourcesRootProps;
  RootProps: ChatSourcesRootProps;
  TriggerProps: ChatSourcesTriggerProps;
  ContentProps: ChatSourcesContentProps;
  ListProps: ChatSourcesListProps;
  FaviconsProps: ChatSourcesFaviconsProps;
};

export { chatSourceVariants } from "../../../styles/src/components/chat-source/index.ts";
export type { ChatSourceVariants } from "../../../styles/src/components/chat-source/index.ts";
export type { ChatSourceData, ChatSourceType } from "./context.ts";
export type { ChatSourcesLabels } from "./labels.ts";
export * from "./list.tsx";
export * from "./pill.tsx";
export * from "./source.tsx";
export type { ChatSourceRootProps as ChatSourceProps } from "./source.tsx";
export * from "./sources.tsx";
export type { ChatSourcesRootProps as ChatSourcesProps } from "./sources.tsx";
