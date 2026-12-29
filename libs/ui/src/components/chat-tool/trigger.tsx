import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Wrench } from "lucide";

import { chatToolVariants } from "../../../styles/src/components/chat-tool/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { CountLine } from "../../utils/count-line.tsx";
import { splitLive } from "../../utils/live.tsx";
import { RunMark } from "../../utils/run-mark.tsx";
import type { RunMarkStatus } from "../../utils/run-mark.tsx";
import { DisclosureHeading, DisclosureIndicator, DisclosureTrigger } from "../disclosure/disclosure.tsx";
import { ChatToolContext } from "./context.ts";
import type { ChatToolState } from "./context.ts";
import type { ChatToolLabels } from "./labels.ts";

const SLOTS = chatToolVariants();

/** Props of the line that opens a tool call or a group of them. */
export interface ChatToolTriggerProps {
  /** What stands in the line, before the arrow. */
  children?: Content;
  /** Heading level of the element around the line. @default 3 */
  level?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The line that says what the tool does. A press opens and folds the call. */
export const ChatToolTrigger = (props: ChatToolTriggerProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children", "level"]);
  return (
    <DisclosureHeading class={SLOTS.heading()} level={local.level ?? 3}>
      <DisclosureTrigger
        class={composeSlotClassName(SLOTS.trigger, local.class)}
        data-slot="chat-tool-trigger"
      >
        {local.children}
        <DisclosureIndicator class={SLOTS.indicator()} />
      </DisclosureTrigger>
    </DisclosureHeading>
  );
};

/** Props of the words in the line. */
export interface ChatToolTitleProps {
  /** What the tool does, in plain words. */
  title: string;
  /** A short text at the end of the line, such as a size. */
  detail?: string;
  /** Added to the classes of the title, and wins over them. */
  class?: string;
}

/** Words that change with motion, for `ChatTool.Trigger`. */
export const ChatToolTitle = (props: ChatToolTitleProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "detail", "title"]);
  return (
    <>
      <span class={composeSlotClassName(SLOTS.title, local.class)} data-slot="chat-tool-title">
        <CountLine words={local.title} />
      </span>
      <CountLine class={SLOTS.detail()} data-slot="chat-tool-detail" words={local.detail ?? ""} />
    </>
  );
};

/** How the mark is drawn and named in a state. */
interface MarkOfState {
  /** The drawing of the mark, see `RunMark`. */
  mark: RunMarkStatus;
  /** The word a screen reader hears for the mark. */
  label: keyof ChatToolLabels;
}

const MARKS: Record<ChatToolState, MarkOfState> = {
  "input-streaming": { mark: "running", label: "running" },
  "input-available": { mark: "running", label: "running" },
  "output-available": { mark: "done", label: "completed" },
  "output-error": { mark: "failed", label: "failed" },
  "output-denied": { mark: "stopped", label: "denied" },
  "requires-action": { mark: "waiting", label: "waiting" },
};

/** Props of the mark at the start of the line. */
export interface ChatToolStatusIconProps {
  /** The state to show instead of the one of the call. @default the root `state` */
  state?: ChatToolState;
  /** Lucide icon in place of the mark. */
  icon?: IconNode;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Shows how the call stands, as a mark with a name for screen readers. */
export const ChatToolStatusIcon = (props: ChatToolStatusIconProps): JSX.Element => {
  const [local] = splitLive(props, ["state", "icon", "class"]);
  const context = useContext(ChatToolContext);
  /** The state to show: its own, or the one of the call. */
  const state = (): ChatToolState => local.state ?? context.state();
  return (
    <span
      class={composeSlotClassName(SLOTS.statusIcon, local.class)}
      role="img"
      aria-label={context.label(MARKS[state()].label)}
      data-state={state()}
      data-slot="chat-tool-status-icon"
    >
      {local.icon ? (
        <Icon icon={local.icon} size={18} aria-hidden="true" />
      ) : (
        <RunMark status={MARKS[state()].mark} />
      )}
    </span>
  );
};

/** Props of the wrench, which only takes a class. */
export interface ChatToolIconProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** A wrench from lucide, for a line of your own. */
export const ChatToolIcon = (props: ChatToolIconProps): JSX.Element => (
  <Icon
    icon={Wrench}
    size={16}
    class={composeSlotClassName(SLOTS.toolIcon, props.class)}
    aria-hidden="true"
  />
);
