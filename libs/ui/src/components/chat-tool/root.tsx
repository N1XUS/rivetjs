import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatToolVariants } from "../../../styles/src/components/chat-tool/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { DisclosureRoot } from "../disclosure/disclosure.tsx";
import type { DisclosureRootProps } from "../disclosure/disclosure.tsx";
import { ChatToolApproval } from "./approval.tsx";
import { ChatToolArgs, ChatToolContent, ChatToolError, ChatToolFacts, ChatToolResult } from "./content.tsx";
import type { ChatToolFact } from "./content.tsx";
import { ChatToolContext } from "./context.ts";
import type { ChatToolState } from "./context.ts";
import { createFolding } from "./folding.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { ChatToolLabels } from "./labels.ts";
import { ChatToolStatusIcon, ChatToolTitle, ChatToolTrigger } from "./trigger.tsx";

const SLOTS = chatToolVariants();

/** What an app says about a tool call. All of it is live. */
export interface ChatToolRootProps extends Omit<
  DisclosureRootProps,
  "class" | "children" | "title" | "isExpanded"
> {
  /** How the call stands right now. @default "input-available" */
  state?: ChatToolState;
  /** What it does, in plain words: "Delete old exports?", then "Deleted 23 of 214". @default `triggerPrefix` and `toolName` */
  title?: string;
  /** A short text at the end of the line: "1.2 GB". */
  detail?: string;
  /** Name of the tool, when there is no `title`. */
  toolName?: string;
  /** Stands before the tool name, such as "Used tool: ". */
  triggerPrefix?: Content;
  /** What the call is about, for people: a few names with their values. */
  facts?: readonly ChatToolFact[];
  /** Tool input, shown as JSON below the line. */
  input?: unknown;
  /** Tool output, shown as JSON once it is there (`output-available`). */
  output?: unknown;
  /** Input as text (partial JSON while it streams); wins over `input`. */
  argsText?: string;
  /** Says what went wrong, shown with `output-error`. */
  errorText?: string;
  /** Called when somebody lets the tool run. */
  onApprove?: () => void;
  /** Called when somebody says no to the tool. */
  onReject?: () => void;
  /** Yes deletes or overwrites something: its button is red. */
  isDestructive?: boolean;
  /** Open or folded: a value, an accessor or a two-way Signal. */
  isExpanded?: boolean | Signal<boolean> | (() => boolean);
  /** Whether it starts open when the component holds it. @default open while it asks */
  defaultExpanded?: boolean;
  /** Opens when it asks and folds with the answer. @default true */
  isAutoFolding?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<ChatToolLabels>;
  /** Your own layout of the parts, in place of ours. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** One call of a tool in an answer: a line that says what it does, and below it what went in and came out. */
export const ChatToolRoot = (props: ChatToolRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "argsText",
    "children",
    "class",
    "defaultExpanded",
    "detail",
    "errorText",
    "facts",
    "input",
    "isAutoFolding",
    "isDestructive",
    "isExpanded",
    "labels",
    "onApprove",
    "onExpandedChange",
    "onReject",
    "output",
    "ref",
    "state",
    "title",
    "toolName",
    "triggerPrefix",
  ]);
  const root = createRef<HTMLElement>();
  /** How the call stands, also when the app says nothing. */
  const state = (): ChatToolState => local.state ?? "input-available";
  /** Whether the call waits for an answer right now. */
  const asks = (): boolean => state() === "requires-action";
  /** Looks up a text: the one of the app, or ours. */
  const label = (key: keyof ChatToolLabels): string => local.labels?.[key] ?? DEFAULT_LABELS[key];
  const { follow, hasAsked, isExpanded, setExpanded } = createFolding(local, state, root);
  clientEffect(() => follow(), { when: "interaction" });
  const context = { state, asks, label };

  // Functions: the parts must be created inside the provider.
  /** Our own layout, for a call without children. */
  const preset = () => (
    <>
      <ChatToolTrigger>
        <ChatToolStatusIcon />
        {local.title === undefined ? (
          <span class={SLOTS.triggerLabel()}>
            {local.triggerPrefix}
            <strong class={SLOTS.toolName()}>{local.toolName}</strong>
          </span>
        ) : (
          <ChatToolTitle title={local.title} detail={local.detail} />
        )}
      </ChatToolTrigger>
      <ChatToolContent>
        {local.facts ? <ChatToolFacts items={local.facts} /> : null}
        {local.argsText !== undefined || local.input !== undefined ? (
          <ChatToolArgs input={local.argsText ?? local.input} />
        ) : null}
        <Show when={state() === "output-available" && local.output !== undefined}>
          <ChatToolResult value={local.output} />
        </Show>
        <Show when={state() === "output-error"}>
          <ChatToolError>{local.errorText}</ChatToolError>
        </Show>
        <Show when={hasAsked() || asks()}>
          <ChatToolApproval
            isDestructive={local.isDestructive}
            onApprove={() => local.onApprove?.()}
            onReject={() => local.onReject?.()}
          >
            {local.title === undefined ? label("question") : null}
          </ChatToolApproval>
        </Show>
      </ChatToolContent>
    </>
  );
  /** The disclosure around line and content. */
  const body = () => (
    <DisclosureRoot
      data-chat-tool=""
      {...rest}
      ref={(element: HTMLDivElement) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      isExpanded={isExpanded()}
      onExpandedChange={setExpanded}
      {...({ "data-state": state } as {})}
    >
      {local.children ?? preset()}
    </DisclosureRoot>
  );
  return (
    <Provider token={ChatToolContext} value={context}>
      {body()}
    </Provider>
  );
};
