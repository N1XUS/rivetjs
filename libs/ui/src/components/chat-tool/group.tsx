import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatToolVariants } from "../../../styles/src/components/chat-tool/index.ts";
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
import type { ChatToolContentProps } from "./content.tsx";
import type { ChatToolTriggerProps } from "./trigger.tsx";

const SLOTS = chatToolVariants();

/** Props of a group of tool calls, which takes all props of a Disclosure. */
export interface ChatToolGroupRootProps extends Omit<DisclosureRootProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Several tool calls folded behind one line. */
export const ChatToolGroupRoot = (props: ChatToolGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <DisclosureRoot class={composeSlotClassName(SLOTS.group, local.class)} data-chat-tool-group="" {...rest}>
      {local.children}
    </DisclosureRoot>
  );
};

/** The line that opens and folds the group. */
export const ChatToolGroupTrigger = (props: ChatToolTriggerProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children", "level"]);
  return (
    <DisclosureHeading class={SLOTS.heading()} level={local.level ?? 3}>
      <DisclosureTrigger
        class={composeSlotClassName(SLOTS.groupTrigger, local.class)}
        data-slot="chat-tool-group-trigger"
      >
        {local.children}
        <DisclosureIndicator class={SLOTS.indicator()} />
      </DisclosureTrigger>
    </DisclosureHeading>
  );
};

/** Holds the tool calls of the group, folded below its line. */
export const ChatToolGroupContent = (props: ChatToolContentProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children"]);
  return (
    <DisclosureContent class={SLOTS.content()} data-slot="chat-tool-group-content">
      <DisclosureBody class={composeSlotClassName(SLOTS.groupBody, local.class)}>
        {local.children}
      </DisclosureBody>
    </DisclosureContent>
  );
};
