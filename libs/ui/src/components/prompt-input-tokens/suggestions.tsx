import { resumedId } from "@rivetjs/cdk/id";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { readGiven } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { PromptInputTokensContext, useTokens } from "./context.tsx";
import type { PromptInputTokensState, PromptTokenAnchor } from "./types.ts";

const SLOTS = promptInputVariants();

/** Which side of the caret the suggestions open to. */
export type PromptTokenPlacement = "bottom start" | "bottom end" | "top start" | "top end";

/** Props of the list of suggestions, which take every other attribute of a `div`. */
export interface PromptInputTokenSuggestionsProps extends Omit<PartProps<"div">, "role"> {
  /** Token state; optional inside `PromptInputTokens`. */
  tokens?: PromptInputTokensState;
  /** Shows the list when you decide it. @default tokens.isOpen */
  isOpen?: boolean | (() => boolean);
  /** Side of the caret. Use "top start" for a composer docked at the bottom of the viewport. @default "bottom start" */
  placement?: PromptTokenPlacement;
  /** Names the list for screen readers. @default "Suggestions" */
  "aria-label"?: string;
}

/** The list at the caret. The focus stays in the field. */
export const PromptInputTokenSuggestions = (props: PromptInputTokenSuggestionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "tokens",
    "isOpen",
    "placement",
    "aria-label",
  ]);
  const tokens = useTokens(local.tokens, "TokenSuggestions");
  const placement = local.placement ?? "bottom start";
  /** Tells whether the list shows: the app says it, or the token field does. */
  const open = (): boolean =>
    local.isOpen === undefined ? tokens.isOpen() : readGiven<boolean>(local.isOpen);
  /** Reads one edge of the caret box as a CSS length. */
  const px = (key: keyof PromptTokenAnchor): string | undefined => {
    const anchor = tokens.anchor();
    return anchor ? `${anchor[key]}px` : undefined;
  };
  return (
    <Provider token={PromptInputTokensContext} value={tokens}>
      <div
        class={composeSlotClassName(SLOTS.tokenSuggestions, local.class)}
        id={tokens.listId}
        role="listbox"
        aria-label={local["aria-label"] ?? "Suggestions"}
        hidden={!open()}
        data-open={open() ? "true" : undefined}
        data-placement={placement}
        style={{
          "--prompt-input-token-x": px("x"),
          "--prompt-input-token-top": px("top"),
          "--prompt-input-token-bottom": px("bottom"),
        }}
        data-slot="prompt-input-token-suggestions"
        onPointerDown={(event: PointerEvent) => event.preventDefault()}
        onMouseDown={(event: MouseEvent) => event.preventDefault()}
        {...rest}
      >
        {local.children}
      </div>
    </Provider>
  );
};

/** Props of one suggestion, which take every other attribute of a `div`. */
export interface PromptInputTokenSuggestionProps extends Omit<PartProps<"div">, "role" | "id"> {
  /** Stable key (also the inserted token's `value` by default). */
  id?: string;
  /** Text of the option for its key when `id` is missing. */
  textValue?: string;
  /** Token text inserted when picked without `onAction` (e.g. "@ana"). */
  token?: string;
  /** Picked (click / Enter). Default: `tokens.insertToken(token, { value: id })`. */
  onAction?: () => void;
  /** Keeps the suggestion from being picked. */
  isDisabled?: boolean;
}

/** Makes a text fit into the id of an element. */
const optionKey = (value: string): string => value.replace(/[^A-Za-z0-9_-]+/g, "-");

/** One suggestion. A press or Enter puts its token into the text. */
export const PromptInputTokenSuggestion = (props: PromptInputTokenSuggestionProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "id",
    "textValue",
    "token",
    "onAction",
    "isDisabled",
  ]);
  const tokens = useTokens(undefined, "TokenSuggestion");
  const { id: value, onAction, token } = local;
  const id = `${tokens.listId}-${optionKey(value ?? local.textValue ?? token ?? resumedId())}`;
  const disabled = local.isDisabled === true;
  /** Tells whether Enter would pick this one. */
  const active = (): boolean => tokens.activeId() === id;
  return (
    <div
      class={composeSlotClassName(SLOTS.tokenSuggestion, local.class)}
      id={id}
      role="option"
      aria-selected={active() ? "true" : "false"}
      aria-disabled={disabled ? "true" : undefined}
      data-focused={active() ? "true" : undefined}
      data-disabled={disabled ? "true" : undefined}
      data-slot="prompt-input-token-suggestion"
      onPointerMove={() => {
        if (!disabled && !active()) tokens.field.activate(id);
      }}
      onClick={() => {
        if (disabled) return;
        if (onAction) onAction();
        else if (token) tokens.insertToken(token, { value });
      }}
      {...rest}
    >
      {local.children ?? local.textValue ?? token}
    </div>
  );
};
