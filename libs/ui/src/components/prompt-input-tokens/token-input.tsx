import { isSubmitKey } from "@rivetjs/cdk/chat";
import type { PromptSegment } from "@rivetjs/cdk/chat";
import { useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { isLocked, PromptInputContext } from "../prompt-input/context.ts";
import { syncCompactExpanded } from "../prompt-input/field-size.ts";
import { ownComposer, PromptInputTokensContext, useTokens } from "./context.tsx";
import { PromptInputToken } from "./token.tsx";
import type { PromptInputTokensState } from "./types.ts";

const SLOTS = promptInputVariants();

/** Props of the token field, which take every attribute of a `textarea` but its value. */
export interface PromptInputTokenInputProps extends Omit<ElementProps<"textarea">, "value" | "defaultValue"> {
  /** Token state; optional inside `PromptInputTokens`. */
  tokens?: PromptInputTokensState;
  /** Render each mirror segment (default `PromptInputToken`); return a `PromptInputToken` (it measures the caret). */
  children?: (segment: () => PromptSegment, index: () => number) => JSX.Element;
  /** Shown while the field is empty. @default "What do you want to know?" */
  placeholder?: string;
  /** Names the field for screen readers. @default the placeholder */
  "aria-label"?: string;
  /** Shift+Enter inserts a newline (otherwise it submits too). @default true */
  allowsNewlines?: boolean;
  /** Lets the text be read and copied, not changed. @default false */
  isReadOnly?: boolean;
  /** Keeps people from typing in the field. @default the composer's disabled / run-lock state */
  isDisabled?: boolean;
}

/** Reads the field that an event belongs to. */
const fieldOf = (event: Event): HTMLTextAreaElement => event.currentTarget as HTMLTextAreaElement;

/** A field whose text can hold tokens. A picture of the text with the pills in it lies behind a native `textarea`. */
export const PromptInputTokenInput = (props: PromptInputTokenInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "tokens",
    "children",
    "placeholder",
    "aria-label",
    "allowsNewlines",
    "isReadOnly",
    "isDisabled",
  ]);
  const tokens = useTokens(local.tokens, "TokenInput");
  const context = useContext(PromptInputContext);
  ownComposer(context, tokens);
  const { field } = tokens;
  const allowsNewlines = local.allowsNewlines !== false;
  const isCompact = context.layout === "compact";
  const placeholder = local.placeholder ?? "What do you want to know?";
  const render = local.children;

  /** Takes the text of the field into the segments. */
  const onInput = (event: Event): void => {
    field.input(fieldOf(event));
    if (isCompact) syncCompactExpanded(fieldOf(event));
  };
  /** Handles the keys for tokens and suggestions, then the one that sends. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (field.keyDown(fieldOf(event), event)) return;
    if (!isSubmitKey(event, allowsNewlines)) return;
    event.preventDefault();
    context.submit?.(event.currentTarget);
  };
  return (
    <Provider token={PromptInputTokensContext} value={tokens}>
      <div class={SLOTS.tokenField()} data-slot="prompt-input-token-field">
        <div class={SLOTS.tokenMirror()} aria-hidden="true" data-slot="prompt-input-token-mirror">
          <For each={() => tokens.value()} by={(_: PromptSegment, index: number) => index}>
            {(segment: () => PromptSegment, index: () => number) =>
              render ? render(segment, index) : <PromptInputToken segment={segment} index={index} />
            }
          </For>
          {/* An empty letter, so that the place after the last one can be measured. */}
          <span data-slot="prompt-input-token-end">{"\u200b"}</span>
        </div>
        <textarea
          class={composeSlotClassName(SLOTS.tokenInput, local.class)}
          rows={1}
          placeholder={placeholder}
          aria-label={local["aria-label"] ?? placeholder}
          aria-autocomplete="list"
          aria-controls={tokens.listId}
          aria-activedescendant={tokens.isOpen() ? (tokens.activeId() ?? undefined) : undefined}
          disabled={local.isDisabled === true || isLocked(context)}
          readOnly={local.isReadOnly === true}
          value={tokens.text()}
          spellCheck={false}
          data-slot="prompt-input-token-input"
          onFocus={(event) => field.focus(fieldOf(event))}
          onBlur={() => field.blur()}
          onInput={onInput}
          onKeyDown={onKeyDown}
          onKeyUp={(event) => field.caret(fieldOf(event))}
          onPointerUp={(event) => field.caret(fieldOf(event))}
          onSelect={(event) => field.caret(fieldOf(event))}
          onScroll={(event) => field.scroll(fieldOf(event))}
          {...rest}
        />
      </div>
    </Provider>
  );
};
