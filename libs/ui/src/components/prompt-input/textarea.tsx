import { autosizeTextArea, isSubmitKey } from "@rivetjs/cdk/chat";
import { setControlledValue } from "@rivetjs/cdk/interactions";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { isLocked, PromptInputContext } from "./context.ts";
import { syncCompactExpanded } from "./field-size.ts";

const SLOTS = promptInputVariants();

/** Props of the field, which take every attribute of a `textarea` but its value. */
export interface PromptInputTextAreaProps extends Omit<ElementProps<"textarea">, "value"> {
  /** Turn off growing with the content. */
  disableAutosize?: boolean;
  /** Shift+Enter inserts a newline (otherwise Shift+Enter submits too). @default true */
  allowsNewlines?: boolean;
  /** Shown while the field is empty. @default "What do you want to know?" */
  placeholder?: string;
  /** Names the field for screen readers. @default the placeholder */
  "aria-label"?: string;
}

/** The field for the text. It grows with it, Enter sends and Shift+Enter makes a new line. */
export const PromptInputTextArea = (props: PromptInputTextAreaProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "disableAutosize",
    "allowsNewlines",
    "placeholder",
    "aria-label",
    "onInput",
    "onKeyDown",
  ]);
  const context = useContext(PromptInputContext);
  const state = context.state;
  const isGrowing = local.disableAutosize !== true;
  const allowsNewlines = local.allowsNewlines !== false;
  const isCompact = context.layout === "compact";
  /** Reads the placeholder, which is also the usual name of the field. */
  const placeholder = (): string => local.placeholder ?? "What do you want to know?";
  return (
    <textarea
      class={composeSlotClassName(SLOTS.textarea, local.class)}
      rows={1}
      placeholder={placeholder()}
      aria-label={local["aria-label"] ?? placeholder()}
      disabled={isLocked(context)}
      value={state ? state.value() : ""}
      data-autosize={isGrowing ? undefined : "false"}
      data-slot="prompt-input-textarea"
      onInput={(event: Event) => {
        if (!appFirst(local.onInput, event)) return;
        const textarea = event.currentTarget as HTMLTextAreaElement;
        if (state) setControlledValue(state, textarea.value);
        if (isGrowing) autosizeTextArea(textarea);
        if (isCompact) syncCompactExpanded(textarea);
      }}
      onKeyDown={(event: KeyboardEvent) => {
        if (!appFirst(local.onKeyDown, event)) return;
        if (!isSubmitKey(event, allowsNewlines)) return;
        event.preventDefault();
        context.submit?.(event.currentTarget);
      }}
      {...rest}
    />
  );
};
