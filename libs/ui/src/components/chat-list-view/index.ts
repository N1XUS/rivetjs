import {
  ChatListViewIcon,
  ChatListViewItem,
  ChatListViewItemContent,
  ChatListViewMeta,
  ChatListViewPreview,
  ChatListViewRoot,
  ChatListViewSection,
  ChatListViewTitle,
} from "./chat-list-view.tsx";
import type {
  ChatListViewItemProps,
  ChatListViewPartProps,
  ChatListViewRootProps,
} from "./chat-list-view.tsx";

/** The list of conversations beside a chat, for a sidebar. */
export const ChatListView = Object.assign(ChatListViewRoot, {
  Root: ChatListViewRoot,
  Item: ChatListViewItem,
  Icon: ChatListViewIcon,
  ItemContent: ChatListViewItemContent,
  Title: ChatListViewTitle,
  Preview: ChatListViewPreview,
  Meta: ChatListViewMeta,
  Section: ChatListViewSection,
});

/** The props of all parts by name, such as `ChatListView["ItemProps"]`. */
export type ChatListView = {
  Props: ChatListViewRootProps;
  RootProps: ChatListViewRootProps;
  ItemProps: ChatListViewItemProps;
  PartProps: ChatListViewPartProps;
};

export {
  ChatListViewRoot,
  ChatListViewItem,
  ChatListViewIcon,
  ChatListViewItemContent,
  ChatListViewTitle,
  ChatListViewPreview,
  ChatListViewMeta,
  ChatListViewSection,
} from "./chat-list-view.tsx";
export type {
  ChatListViewRootProps,
  ChatListViewRootProps as ChatListViewProps,
  ChatListViewItemProps,
  ChatListViewPartProps,
} from "./chat-list-view.tsx";

export { chatListViewVariants } from "../../../styles/src/components/chat-list-view/index.ts";

export type { ChatListViewVariants } from "../../../styles/src/components/chat-list-view/index.ts";
