import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleX } from "lucide";

import { chatToolVariants } from "../../../styles/src/components/chat-tool/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import {
  CodeBlockCode,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLanguage,
  CodeBlockRoot,
} from "../code-block/code-block.tsx";
import { DisclosureBody, DisclosureContent } from "../disclosure/disclosure.tsx";
import { ChatToolContext } from "./context.ts";

const SLOTS = chatToolVariants();

/** Props of the part that opens below the line. */
export interface ChatToolContentProps {
  /** What stands below the line once it is open. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** What went into the tool and what came out, folded below the line. */
export const ChatToolContent = (props: ChatToolContentProps): JSX.Element => {
  const [local] = splitLive(props, ["class", "children"]);
  return (
    <DisclosureContent class={SLOTS.content()} data-slot="chat-tool-content">
      <DisclosureBody class={composeSlotClassName(SLOTS.body, local.class)}>{local.children}</DisclosureBody>
    </DisclosureContent>
  );
};

/** One line of `ChatTool.Facts`: a name with its value. */
export interface ChatToolFact {
  /** Says what the value is, such as "From". */
  label: string;
  /** The value itself, as people read it. */
  value: string;
}

/** Props of the list of facts about a call. */
export interface ChatToolFactsProps extends ElementProps<"dl"> {
  /** The names and values, from top to bottom. */
  items: readonly ChatToolFact[];
}

/** For a row that is about to go: its place has no fact any more. */
const NO_FACT: ChatToolFact = { label: "", value: "" };

/** Names with their values, one per line. */
export const ChatToolFacts = (props: ChatToolFactsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "items"]);
  return (
    <dl data-slot="chat-tool-facts" {...rest} class={composeSlotClassName(SLOTS.facts, local.class)}>
      <For each={() => local.items.map((_, i) => i)} by={(i: number) => i}>
        {(i: () => number) => {
          /** The fact of this row, live. */
          const fact = (): ChatToolFact => local.items[i()] ?? NO_FACT;
          return (
            <div class={SLOTS.fact()}>
              <dt>{fact().label}</dt>
              <dd>{fact().value}</dd>
            </div>
          );
        }}
      </For>
    </dl>
  );
};

/** Props of a block of JSON with its name. */
interface JsonBlockProps {
  /** Stands above the code and names it. */
  label: Content;
  /** The code to show and to copy. */
  text: string;
}

/** Shows JSON with a name and a button that copies it. */
const JsonBlock = (props: JsonBlockProps): JSX.Element => (
  <CodeBlockRoot class={SLOTS.code()}>
    <CodeBlockHeader>
      <CodeBlockLanguage>{props.label}</CodeBlockLanguage>
      <CodeBlockCopyButton code={() => props.text} />
    </CodeBlockHeader>
    <CodeBlockCode code={() => props.text} language="json" wrap />
  </CodeBlockRoot>
);

/** Props of the block that shows what went into the tool. */
export interface ChatToolArgsProps extends PartProps<"div"> {
  /** Tool input: a string as it is, anything else as JSON. */
  input?: unknown;
  /** Stands above the input and names it. @default labels.input */
  label?: Content;
}

/** What went into the tool, also while it still arrives. */
export const ChatToolArgs = (props: ChatToolArgsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "input", "label"]);
  const context = useContext(ChatToolContext);
  return (
    <div data-slot="chat-tool-args" {...rest} class={composeSlotClassName(SLOTS.args, local.class)}>
      {local.children ?? (
        <JsonBlock label={local.label ?? context.label("input")} text={jsonText(local.input ?? "")} />
      )}
    </div>
  );
};

/** Props of the block that shows what came out of the tool. */
export interface ChatToolResultProps extends PartProps<"div"> {
  /** Tool output: a string as it is, anything else as JSON. */
  value?: unknown;
  /** Stands above the output and names it. @default labels.result */
  label?: Content;
}

/** What came out of the tool. Unfolds by CSS when it comes. */
export const ChatToolResult = (props: ChatToolResultProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "label", "value"]);
  const context = useContext(ChatToolContext);
  return (
    <div class={SLOTS.fold()}>
      <div data-slot="chat-tool-result" {...rest} class={composeSlotClassName(SLOTS.result, local.class)}>
        {local.children ?? (
          <JsonBlock label={local.label ?? context.label("result")} text={jsonText(local.value ?? "")} />
        )}
      </div>
    </div>
  );
};

/** Props of the line that says what went wrong. */
export interface ChatToolErrorProps extends PartProps<"div"> {}

/** Says what went wrong, and is announced at once. Without children it says `labels.error`. */
export const ChatToolError = (props: ChatToolErrorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatToolContext);
  return (
    <div class={SLOTS.fold()}>
      <div
        data-slot="chat-tool-error"
        role="alert"
        {...rest}
        class={composeSlotClassName(SLOTS.error, local.class)}
      >
        <Icon icon={CircleX} size={16} class={SLOTS.errorIcon()} aria-hidden="true" />
        <div class={SLOTS.errorText()}>{local.children ?? context.label("error")}</div>
      </div>
    </div>
  );
};

/** Writes a value for people: a string as it is, anything else as JSON on several lines. */
const jsonText = (value: unknown): string => {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2) ?? String(value);
  } catch {
    return String(value);
  }
};
