import { onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatSourceVariants } from "../../../styles/src/components/chat-source/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import {
  DisclosureBody,
  DisclosureContent,
  DisclosureHeading,
  DisclosureIndicator,
  DisclosureRoot,
  DisclosureTrigger,
} from "../disclosure/disclosure.tsx";
import type { DisclosureRootProps } from "../disclosure/disclosure.tsx";
import { ChatSourcesContext, NO_SOURCES } from "./context.ts";
import type { ChatSourceData } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { ChatSourcesLabels } from "./labels.ts";
import { ChatSourcesFavicons, ChatSourcesList } from "./list.tsx";
import { moveSources } from "./sources-motion-load.ts";

const SLOTS = chatSourceVariants();

/** Props of all sources of an answer behind one line. */
export interface ChatSourcesRootProps extends Omit<DisclosureRootProps, "class" | "children"> {
  /** The sources as data: line and list are made of them. Live. */
  sources?: readonly ChatSourceData[];
  /** Replaces our English words, all of them or some. */
  labels?: Partial<ChatSourcesLabels>;
  /** The icons fly from the line to the pills and back. @default true */
  isAnimated?: boolean;
  /** The parts in an order of your own. @default ChatSources.Trigger and ChatSources.Content */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** All sources of an answer behind one line that opens into a list. */
export const ChatSourcesRoot = (props: ChatSourcesRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isAnimated", "labels", "ref", "sources"]);
  const root = createRef<HTMLDivElement>();
  clientEffect(
    () => {
      const element = root();
      if (element) onCleanup(moveSources(element, () => untrack(() => local.isAnimated) !== false));
    },
    { when: "interaction" },
  );
  /** The sources of the app, or none when it writes the pills itself. */
  const sources = (): readonly ChatSourceData[] => local.sources ?? NO_SOURCES;
  const context = {
    sources,
    /** The words on the line, with the number of sources in them. */
    label: () => (local.labels?.count ?? DEFAULT_LABELS.count)(sources().length),
  };
  /** The disclosure around line and list, made inside the provider. */
  const body = () => (
    <DisclosureRoot
      class={composeSlotClassName(SLOTS.group, local.class)}
      data-chat-sources=""
      {...rest}
      ref={(element: HTMLDivElement) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
    >
      {local.children ?? (
        <>
          <ChatSourcesTrigger />
          <ChatSourcesContent />
        </>
      )}
    </DisclosureRoot>
  );
  return (
    <Provider token={ChatSourcesContext} value={context}>
      {body()}
    </Provider>
  );
};

/** Props of the line that opens the list. */
export interface ChatSourcesTriggerProps {
  /** What stands in the line. @default the number of sources and `ChatSources.Favicons` */
  children?: Content;
  /** Heading level of the element around the line. @default 3 */
  level?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The line that says how many sources there are and opens the list. */
export const ChatSourcesTrigger = (props: ChatSourcesTriggerProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children", "level"]);
  const context = useContext(ChatSourcesContext);
  return (
    <DisclosureHeading class={SLOTS.groupHeading()} level={local.level ?? 3}>
      <DisclosureTrigger
        class={composeSlotClassName(SLOTS.groupTrigger, local.class)}
        data-slot="chat-sources-trigger"
      >
        {local.children ?? (
          <>
            <span>{context?.label()}</span>
            <ChatSourcesFavicons />
          </>
        )}
        <DisclosureIndicator class={SLOTS.groupIndicator()} />
      </DisclosureTrigger>
    </DisclosureHeading>
  );
};

/** Props of the part that opens below the line. */
export interface ChatSourcesContentProps {
  /** What stands below the line. @default ChatSources.List */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Holds the list, folded below the line. */
export const ChatSourcesContent = (props: ChatSourcesContentProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children"]);
  return (
    <DisclosureContent class={SLOTS.groupContent()} data-slot="chat-sources-content">
      <DisclosureBody class={composeSlotClassName(SLOTS.groupBody, local.class)}>
        {local.children ?? <ChatSourcesList />}
      </DisclosureBody>
    </DisclosureContent>
  );
};
