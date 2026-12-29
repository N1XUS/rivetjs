import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { PromptInputContext } from "../prompt-input/context.ts";
import type { PromptInputContextValue } from "../prompt-input/context.ts";
import type { PromptInputTokensState } from "./types.ts";

export const PromptInputTokensContext = createContext<PromptInputTokensState | null>(null);

/** Hands the prompt of the composer to the token field: Send sends its text, and empties it when nobody else holds it. */
export function ownComposer(context: PromptInputContextValue, tokens: PromptInputTokensState): void {
  context.text = tokens.text;
  context.reset = () => tokens.setValue([]);
}

/** Gives a part the token state, from its prop or from around it, and names the part when there is none. */
export function useTokens(tokens: PromptInputTokensState | undefined, part: string): PromptInputTokensState {
  const value = tokens ?? useContext(PromptInputTokensContext);
  if (!value)
    throw new Error(
      `PromptInput${part} needs \`tokens\` (from usePromptInputTokens) or a PromptInputTokens parent.`,
    );
  return value;
}

/** Props of the element-less wrapper around the token field and its suggestions. */
export interface PromptInputTokensProps {
  /** Token state, as `usePromptInputTokens` returns it. */
  tokens: PromptInputTokensState;
  /** The token field and its suggestions, with anything of yours. */
  children?: Content;
}

/** Connects the token field and its suggestions (no DOM). Keep the toolbar and other menus outside it. */
export const PromptInputTokens = (props: PromptInputTokensProps): JSX.Element => {
  const tokens = props.tokens;
  // Here too, not only in the field: siblings such as Send may render before the children do.
  ownComposer(useContext(PromptInputContext), tokens);
  return (
    <Provider token={PromptInputTokensContext} value={tokens}>
      {props.children}
    </Provider>
  );
};
